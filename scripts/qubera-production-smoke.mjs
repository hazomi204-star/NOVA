import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';

const origin = 'https://qubera.us.ci';
const output = { checkedAt: new Date().toISOString(), origin, homepage: null, health: null, tools: [] };
const safeUrl = (value) => {
  try { const u = new URL(value); return u.origin + u.pathname; }
  catch { return String(value).slice(0, 180); }
};
const safeText = (value) => String(value)
  .replace(/Bearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [REDACTED]')
  .replace(/(token|secret|key|authorization)(\s*[:=]\s*)[^\s,;]+/gi, '$1$2[REDACTED]')
  .slice(0, 900);

function cspAllowsOrigin(policy, directiveName, expectedOrigin) {
  const directives = String(policy || '').split(';')
    .map(part => part.trim().split(/\s+/))
    .filter(parts => parts[0]);
  const name = directiveName.toLowerCase();
  const direct = directives.find(parts => parts[0].toLowerCase() === name);
  const fallback = directives.find(parts => parts[0].toLowerCase() === 'default-src');
  const sources = (direct || fallback || []).slice(1);
  return sources.some(source => {
    try {
      const parsed = new URL(source);
      return parsed.origin === expectedOrigin && parsed.pathname === '/'
        && !parsed.search && !parsed.hash && parsed.username === '' && parsed.password === '';
    } catch {
      return false;
    }
  });
}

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
      sidebarExists: !!document.getElementById('qubera-file-sidebar'),
      sidebarRect: (() => { const e=document.getElementById('qubera-file-sidebar'); const r=e?.getBoundingClientRect(); return r?{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}:null; })(),
      mobileToggleExists: !!document.querySelector('[data-qbr-file-toggle]'),
      shellLayoutExists: !!document.querySelector('#root > .qbr-file-shell-layout'),
      theme: document.documentElement.dataset.theme ?? null,
      accent: document.documentElement.dataset.accent ?? null,
      savedPrefs: (() => { try { const p=JSON.parse(localStorage.getItem('of:prefs')||'null'); return p ? {theme:p.theme,accent:p.accent} : null; } catch { return null; } })(),
      scriptInlineAllowed: (() => { const p=document.querySelector('meta[http-equiv="Content-Security-Policy"]'); return !!p; })()
    };
  });
}

const browser = await chromium.launch({ headless: true });
try {
  const homeContext = await browser.newContext();
  const home = await homeContext.newPage();
  const homeErrors = [], homeConsole = [], homeBad = [], homeCsp = [];
  home.on('pageerror', e => homeErrors.push(safeText(e.message)));
  home.on('console', m => { if (m.type() === 'error') homeConsole.push(safeText(m.text())); });
  home.on('requestfailed', r => homeBad.push({url:safeUrl(r.url()),failure:safeText(r.failure()?.errorText||'failed')}));
  home.on('response', r => { if (r.status() >= 400) homeBad.push({url:safeUrl(r.url()),status:r.status()}); });
  home.on('response', r => {
    if (r.url() === origin + '/') {
      const h = r.headers();
      output.homepageResponseHeaders = {
        'content-security-policy': h['content-security-policy'] || '',
        'content-type': h['content-type'] || ''
      };
    }
  });
  home.on('console', m => { if (/Content Security Policy|Refused to|inline event handler/i.test(m.text())) homeCsp.push(safeText(m.text())); });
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
    const apiKeyAuth = await home.evaluate(async () => {
      const cases = [
        {name:'versioned-list',path:'/api/v1/keys',method:'GET'},
        {name:'legacy-list',path:'/api/me/tokens',method:'GET'},
        {name:'versioned-create',path:'/api/v1/keys',method:'POST',body:{name:'unauthenticated-smoke-test',scopes:['read'],expiresInDays:90}},
        {name:'versioned-revoke',path:'/api/v1/keys/tok_unauthenticated-smoke-test',method:'DELETE'}
      ];
      const results = [];
      for (const c of cases) {
        try {
          const r = await fetch(c.path, {
            method:c.method,
            cache:'no-store',
            headers:c.body ? {'content-type':'application/json'} : {},
            body:c.body ? JSON.stringify(c.body) : undefined
          });
          let body = null;
          try { body = await r.json(); } catch {}
          results.push({name:c.name,status:r.status,errorCode:body?.error?.code || body?.error || null});
        } catch (e) {
          results.push({name:c.name,error:String(e).slice(0,180)});
        }
      }
      return results;
    });
    output.homepage = {
      status: response?.status() ?? null,
      title: await home.title(),
      bodyText: safeText(await home.locator('body').innerText().catch(() => '')),
      consoleErrors: homeConsole,
      pageErrors: homeErrors,
      badResponses: homeBad,
      cspErrors: homeCsp,
      cspHeader: (output.homepageResponseHeaders?.['content-security-policy'] || '').slice(0,1600)
    };
    output.health = health;
    output.apiKeyAuth = apiKeyAuth;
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
      serviceWorkerState:null, state:null, appReady:false, toolsListing:null, toolRoute:null, cspErrors:[]
    };
    page.on('pageerror', e => diagnostics.pageErrors.push(safeText(e.stack || e.message)));
    page.on('console', m => { if (m.type() === 'error' && /Content Security Policy|Refused to|inline event handler/i.test(m.text())) diagnostics.cspErrors.push(safeText(m.text())); });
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
      diagnostics.cspHeader = (response?.headers?.()['content-security-policy'] || '').slice(0,1600);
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
  mobilePage.on('pageerror',e=>mobileErrors.push(safeText(e.stack||e.message)));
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
        toggleExists:!!document.querySelector('[data-qbr-file-toggle]'),
        shellLayoutExists:!!document.querySelector('#root > .qbr-file-shell-layout'),
        rootDirectChildren:[...(document.getElementById('root')?.children||[])].map(e=>({tag:e.tagName,id:e.id,className:String(e.className||'').slice(0,160),children:e.childElementCount})),
        headerMatches:[...document.querySelectorAll('#root header')].slice(0,5).map(e=>({tag:e.tagName,id:e.id,className:String(e.className||'').slice(0,160),parent:e.parentElement?.tagName,parentId:e.parentElement?.id,parentClass:String(e.parentElement?.className||'').slice(0,160)})),
        mainMatches:[...document.querySelectorAll('#root main')].slice(0,5).map(e=>({tag:e.tagName,id:e.id,className:String(e.className||'').slice(0,160),parent:e.parentElement?.tagName,parentId:e.parentElement?.id,parentClass:String(e.parentElement?.className||'').slice(0,160)})),
        searchAnchors:[...document.querySelectorAll('#root [data-tour="search"]')].slice(0,4).map(e=>({tag:e.tagName,parent:e.parentElement?.tagName,parentId:e.parentElement?.id,parentClass:String(e.parentElement?.className||'').slice(0,160)})),
        theme:document.documentElement.dataset.theme??null,
        accent:document.documentElement.dataset.accent??null,
        savedPrefs:(()=>{try{const p=JSON.parse(localStorage.getItem('of:prefs')||'null');return p?{theme:p.theme,accent:p.accent}:null}catch{return null}})()
      };
    });
    if(before.toggleExists) await mobilePage.locator('[data-qbr-file-toggle]').click();
    await mobilePage.waitForTimeout(450);
    const after=await mobilePage.evaluate(()=>{
      const side=document.getElementById('qubera-file-sidebar');
      const rect=side?.getBoundingClientRect();
      return {
        width:document.documentElement.clientWidth,
        scrollWidth:document.documentElement.scrollWidth,
        bodyMenuOpen:document.body.classList.contains('qbr-file-open'),
        sidebarLeft:rect?.left??null,
        sidebarRight:rect?.right??null,
        sidebarRect:rect?{left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height}:null,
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
    || !output.apiKeyAuth || output.apiKeyAuth.length !== 4
    || output.apiKeyAuth.some(x => x.status !== 401 || x.error)
    || output.tools.some(t => !t.status || t.status >= 400 || !t.appReady || t.pageErrors.length > 0
      || !t.toolsListing || !t.toolsListing.status || t.toolsListing.status >= 400
      || t.toolsListing.rootChildren === 0 || t.toolsListing.bootFailure
      || !t.toolRoute || !t.toolRoute.status || t.toolRoute.status >= 400
      || t.toolRoute.rootChildren === 0 || t.toolRoute.rootOpacity === '0'
      || t.toolRoute.bootFailure || t.toolRoute.pageErrors.length > 0
      || t.toolRoute.fileInputs < 1)
    || !output.tools.some(t => t.state?.theme === 'black' || t.state?.savedPrefs?.theme === 'black')
    || !output.homepageResponseHeaders?.['content-security-policy']?.includes('sha256-Ggt6p2hFWo1Q1U+Ffdonf1JEGI6ql8u3Kw00y/LBIhc=')
    || !output.homepageResponseHeaders?.['content-security-policy']?.includes('sha256-EPxzc54CULLMHMYK1j89A054EHWybyg9w1jS5J73QQQ=')
    || !output.tools.every(t => t.cspHeader?.includes('sha256-Kxth25NV2dn2PkVw9Ou4mAtAQBmb2yI0Bx3/jhEnT7c='))
    || !output.tools.every(t => cspAllowsOrigin(t.cspHeader, 'style-src', 'https://fonts.googleapis.com') && cspAllowsOrigin(t.cspHeader, 'font-src', 'https://fonts.gstatic.com'))
    || !output.mobile?.status || output.mobile.status >= 400
    || output.mobile.before?.scrollWidth > output.mobile.before?.width
    || output.mobile.before?.scrollWidth > output.mobile.before?.width
    || !output.mobile.before?.sidebarExists
    || !output.mobile.before?.toggleExists
    || !output.mobile.before?.shellLayoutExists
    || output.mobile.after?.scrollWidth > output.mobile.after?.width
    || !output.mobile.after?.bodyMenuOpen
    || !output.mobile.after?.sidebarRect
    || output.mobile.after?.sidebarRect?.width <= 0
    || output.mobile.after?.sidebarRect?.height < output.mobile.after?.height * 0.9
    || output.mobile.after?.sidebarRect?.left < -1
    || output.mobile.after?.sidebarRect?.right > output.mobile.after?.width + 1
    || output.mobile.pageErrors.length > 0;
  if (failed) process.exitCode=1;
} finally { await browser.close(); }
