import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';

const origin = 'https://qubera.us.ci';
const output = { checkedAt: new Date().toISOString(), origin, homepage: null, health: null, tools: [] };
const safeUrl = (value) => {
  try { const u = new URL(value); return u.origin + u.pathname; }
  catch { return String(value).slice(0, 180); }
};
const safeText = (value) => String(value)
  .replace(/Bearer\\s+[A-Za-z0-9._~+\\/-]+=*/gi, 'Bearer [REDACTED]')
  .replace(/(token|secret|key|authorization)(\\s*[:=]\\s*)[^\\s,;]+/gi, '$1$2[REDACTED]')
  .slice(0, 900);

async function appState(page) {
  return page.evaluate(() => {
    const root = document.getElementById('root');
    const style = root ? getComputedStyle(root) : null;
    return {
      htmlClasses: [...document.documentElement.classList],
      rootExists: !!root,
      rootChildren: root?.childElementCount ?? 0,
      rootText: (root?.innerText ?? '').slice(0, 2200),
      rootOpacity: style?.opacity ?? null,
      rootDisplay: style?.display ?? null,
      splashExists: !!document.getElementById('of-splash'),
      bootFailure: /did not finish starting|still starting/i.test(document.body.innerText),
    };
  });
}

const browser = await chromium.launch({ headless: true });
try {
  const homeContext = await browser.newContext();
  const home = await homeContext.newPage();
  const homeErrors = [], homeConsole = [], homeBad = [];
  home.on('pageerror', e => homeErrors.push(safeText(e.message)));
  home.on('console', m => { if (m.type() === 'error') homeConsole.push(safeText(m.text())); });
  home.on('response', r => { if (r.status() >= 400) homeBad.push({url:safeUrl(r.url()),status:r.status()}); });
  try {
    const response = await home.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    await home.waitForTimeout(2200);
    const health = await home.evaluate(async () => {
      try {
        const r = await fetch('/api/health', { cache: 'no-store' });
        const body = await r.json();
        return { status: r.status, app: body.app ?? null, health: body.status ?? null, db: body.db ?? null, dbLatencyMs: body.dbLatencyMs ?? null };
      } catch (e) { return { error: String(e).slice(0, 200) }; }
    });
    output.homepage = {
      status: response?.status() ?? null,
      title: await home.title(),
      bodyText: safeText(await home.locator('body').innerText().catch(() => '')),
      consoleErrors: homeConsole,
      pageErrors: homeErrors,
      badResponses: homeBad
    };
    output.health = health;
  } catch (e) {
    output.homepage = { navigationError: safeText(e.message), consoleErrors: homeConsole, pageErrors: homeErrors, badResponses: homeBad };
  }
  await homeContext.close();

  for (const serviceWorkers of ['allow', 'block']) {
    const context = await browser.newContext({ serviceWorkers });
    const page = await context.newPage();
    const diagnostics = {
      serviceWorkers, status:null, title:null, pageErrors:[], consoleErrors:[],
      failedRequests:[], badResponses:[], scripts:[], stylesheets:[],
      serviceWorkerState:null, state:null, appReady:false, toolsListing:null
    };
    page.on('pageerror', e => diagnostics.pageErrors.push(safeText(e.stack || e.message)));
    page.on('console', m => { if (m.type() === 'error') diagnostics.consoleErrors.push(safeText(m.text())); });
    page.on('requestfailed', r => diagnostics.failedRequests.push({
      url:safeUrl(r.url()), type:r.resourceType(), error:safeText(r.failure()?.errorText || 'request failed')
    }));
    page.on('response', r => { if (r.status() >= 400) diagnostics.badResponses.push({
      url:safeUrl(r.url()), status:r.status(), type:r.request().resourceType()
    }); });
    try {
      const response = await page.goto(origin + '/tools/', { waitUntil:'commit', timeout:25000 });
      diagnostics.status = response?.status() ?? null;
      await page.waitForTimeout(9000);
      diagnostics.title = await page.title();
      diagnostics.state = await appState(page);
      diagnostics.appReady = diagnostics.state.rootExists
        && diagnostics.state.rootChildren > 0
        && diagnostics.state.rootOpacity !== '0'
        && !diagnostics.state.bootFailure;
      diagnostics.scripts = await page.locator('script[src]').evaluateAll(ns => ns.map(n => { const u=new URL(n.src); return u.origin+u.pathname; }));
      diagnostics.stylesheets = await page.locator('link[rel="stylesheet"][href]').evaluateAll(ns => ns.map(n => { const u=new URL(n.href); return u.origin+u.pathname; }));
      diagnostics.serviceWorkerState = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return {supported:false};
        const rs=await navigator.serviceWorker.getRegistrations();
        return {supported:true,controlled:!!navigator.serviceWorker.controller,registrations:rs.map(r=>({
          scope:new URL(r.scope).pathname,active:r.active?new URL(r.active.scriptURL).pathname:null,
          waiting:!!r.waiting,installing:!!r.installing
        }))};
      }).catch(e => ({error:safeText(e.message)}));
      await page.screenshot({path:`qubera-tools-${serviceWorkers}.png`,fullPage:true}).catch(()=>{});

      const listingPage = await context.newPage();
      const listingErrors = [];
      listingPage.on('pageerror', e => listingErrors.push(safeText(e.message)));
      const listingResponse = await listingPage.goto(origin + '/tools/tools', {waitUntil:'commit',timeout:25000});
      await listingPage.waitForTimeout(4500);
      const listingState=await appState(listingPage);
      diagnostics.toolsListing={
        status:listingResponse?.status()??null,
        title:await listingPage.title(),
        rootChildren:listingState.rootChildren,
        rootOpacity:listingState.rootOpacity,
        bootFailure:listingState.bootFailure,
        pageErrors:listingErrors,
        text:safeText(listingState.rootText)
      };
      await listingPage.close({runBeforeUnload:false}).catch(()=>{});

      const toolPage = await context.newPage();
      const toolErrors = [];
      toolPage.on('pageerror', e => toolErrors.push(safeText(e.message)));
      const toolResponse = await toolPage.goto(origin + '/tools/merge-pdf', {waitUntil:'commit',timeout:25000});
      await toolPage.waitForTimeout(7000);
      const toolState = await appState(toolPage);
      diagnostics.toolRoute = {
        status:toolResponse?.status()??null,
        title:await toolPage.title(),
        rootChildren:toolState.rootChildren,
        rootOpacity:toolState.rootOpacity,
        bootFailure:toolState.bootFailure,
        pageErrors:toolErrors,
        fileInputs:await toolPage.locator('input[type="file"]').count(),
        hasDropzone:await toolPage.locator('input[type="file"],[data-dropzone],label[for]').count()>0,
        text:safeText(toolState.rootText)
      };
      await toolPage.close({runBeforeUnload:false}).catch(()=>{});
    } catch(e) {
      diagnostics.navigationError=safeText(e.message);
    }
    output.tools.push(diagnostics);
    await context.close();
  }

  const mobileContext = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  const mobilePage = await mobileContext.newPage();
  const mobileErrors=[];
  mobilePage.on('pageerror',e=>mobileErrors.push(safeText(e.message)));
  try {
    const response=await mobilePage.goto(origin+'/tools/',{waitUntil:'commit',timeout:25000});
    await mobilePage.waitForTimeout(6500);
    const before=await mobilePage.evaluate(()=>{
      const side=document.getElementById('qubera-file-sidebar');
      const rect=side?.getBoundingClientRect();
      return {
        width:document.documentElement.clientWidth,
        scrollWidth:document.documentElement.scrollWidth,
        rootOpacity:getComputedStyle(document.getElementById('root')).opacity,
        rootChildren:document.getElementById('root')?.childElementCount??0,
        sidebarExists:!!side,
        sidebarWidth:rect?.width??null,
        toggleExists:!!document.querySelector('[data-qbr-file-toggle]')
      };
    });
    if(before.toggleExists) await mobilePage.locator('[data-qbr-file-toggle]').click();
    await mobilePage.waitForTimeout(250);
    const after=await mobilePage.evaluate(()=>{
      const side=document.getElementById('qubera-file-sidebar');
      const rect=side?.getBoundingClientRect();
      return {
        width:document.documentElement.clientWidth,
        scrollWidth:document.documentElement.scrollWidth,
        bodyMenuOpen:document.body.classList.contains('qbr-file-open'),
        sidebarLeft:rect?.left??null,
        sidebarRight:rect?.right??null,
        sidebarTransform:side?getComputedStyle(side).transform:null
      };
    });
    output.mobile={status:response?.status()??null,before,after,pageErrors:mobileErrors};
    await mobilePage.screenshot({path:'qubera-tools-mobile.png',fullPage:true}).catch(()=>{});
  } catch(e) {
    output.mobile={navigationError:safeText(e.message),pageErrors:mobileErrors};
  }
  await mobileContext.close();

  await fs.writeFile('qubera-production-smoke.json',JSON.stringify(output,null,2));
  console.log(JSON.stringify(output,null,2));
  const failed = !output.homepage?.status || output.homepage.status >= 400
    || output.health?.health !== 'ok' || output.health?.db !== 'ok'
    || output.tools.some(t => !t.status || t.status >= 400 || !t.appReady || t.pageErrors.length > 0
      || !t.toolsListing || !t.toolsListing.status || t.toolsListing.status >= 400
      || t.toolsListing.rootChildren === 0 || t.toolsListing.bootFailure
      || !t.toolRoute || !t.toolRoute.status || t.toolRoute.status >= 400
      || t.toolRoute.rootChildren === 0 || t.toolRoute.rootOpacity === '0'
      || t.toolRoute.bootFailure || t.toolRoute.pageErrors.length > 0)
    || !output.mobile?.status || output.mobile.status >= 400
    || output.mobile.before?.scrollWidth > output.mobile.before?.width
    || output.mobile.after?.scrollWidth > output.mobile.after?.width
    || !output.mobile.after?.bodyMenuOpen
    || output.mobile.pageErrors.length > 0;
  if (failed) process.exitCode=1;
} finally { await browser.close(); }
