import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';

const origin = 'https://qubera.us.ci';
const output = { checkedAt: new Date().toISOString(), origin, homepage: null, health: null, tools: [] };

const safeUrl = (value) => {
  try {
    const u = new URL(value);
    return u.origin + u.pathname;
  } catch { return String(value).slice(0, 180); }
};
const safeText = (value) => String(value)
  .replace(/Bearer\\s+[A-Za-z0-9._~+\\/-]+=*/gi, 'Bearer [REDACTED]')
  .replace(/(token|secret|key|authorization)(\\s*[:=]\\s*)[^\\s,;]+/gi, '$1$2[REDACTED]')
  .slice(0, 700);

const browser = await chromium.launch({ headless: true });
try {
  const homeContext = await browser.newContext();
  const home = await homeContext.newPage();
  const homeErrors = [];
  home.on('pageerror', e => homeErrors.push(safeText(e.message)));
  let homeStatus = null;
  try {
    const response = await home.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    homeStatus = response?.status() ?? null;
    await home.waitForTimeout(1500);
    const health = await home.evaluate(async () => {
      try {
        const r = await fetch('/api/health', { cache: 'no-store' });
        const body = await r.json();
        return { status: r.status, app: body.app ?? null, health: body.status ?? null, db: body.db ?? null };
      } catch (e) { return { error: String(e).slice(0, 200) }; }
    });
    output.homepage = {
      status: homeStatus,
      title: await home.title(),
      bodyText: safeText(await home.locator('body').innerText().catch(() => '')),
      pageErrors: homeErrors,
      health
    };
    output.health = health;
  } catch (e) {
    output.homepage = { status: homeStatus, navigationError: safeText(e.message), pageErrors: homeErrors };
  }
  await homeContext.close();

  for (const serviceWorkers of ['allow', 'block']) {
    const context = await browser.newContext({ serviceWorkers });
    const page = await context.newPage();
    const diagnostics = {
      serviceWorkers,
      status: null,
      title: null,
      pageErrors: [],
      consoleErrors: [],
      failedRequests: [],
      badResponses: [],
      scripts: [],
      stylesheets: [],
      serviceWorkerState: null,
      bodyText: '',
      bootFailure: false
    };
    page.on('pageerror', error => diagnostics.pageErrors.push(safeText(error.stack || error.message)));
    page.on('console', message => {
      if (message.type() === 'error') diagnostics.consoleErrors.push(safeText(message.text()));
    });
    page.on('requestfailed', request => diagnostics.failedRequests.push({
      url: safeUrl(request.url()),
      type: request.resourceType(),
      error: safeText(request.failure()?.errorText || 'request failed')
    }));
    page.on('response', response => {
      if (response.status() >= 400) diagnostics.badResponses.push({
        url: safeUrl(response.url()),
        status: response.status(),
        type: response.request().resourceType()
      });
    });

    try {
      const response = await page.goto(origin + '/tools/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      diagnostics.status = response?.status() ?? null;
      await page.waitForTimeout(14000);
      diagnostics.title = await page.title();
      diagnostics.bodyText = safeText(await page.locator('body').innerText().catch(() => ''));
      diagnostics.bootFailure = /did not finish starting|still starting/i.test(diagnostics.bodyText);
      diagnostics.scripts = await page.locator('script[src]').evaluateAll(nodes => nodes.map(n => {
        const u = new URL(n.src); return u.origin + u.pathname;
      }));
      diagnostics.stylesheets = await page.locator('link[rel="stylesheet"][href]').evaluateAll(nodes => nodes.map(n => {
        const u = new URL(n.href); return u.origin + u.pathname;
      }));
      diagnostics.serviceWorkerState = await page.evaluate(async () => {
        if (!('serviceWorker' in navigator)) return { supported: false };
        const regs = await navigator.serviceWorker.getRegistrations();
        return {
          supported: true,
          controlled: !!navigator.serviceWorker.controller,
          registrations: regs.map(r => ({
            scope: new URL(r.scope).pathname,
            active: r.active ? new URL(r.active.scriptURL).pathname : null,
            waiting: !!r.waiting,
            installing: !!r.installing
          }))
        };
      }).catch(e => ({ error: safeText(e.message) }));
      await page.screenshot({ path: `qubera-tools-${serviceWorkers}.png`, fullPage: true }).catch(() => {});
    } catch (e) {
      diagnostics.navigationError = safeText(e.message);
    }
    output.tools.push(diagnostics);
    await context.close();
  }

  await fs.writeFile('qubera-production-smoke.json', JSON.stringify(output, null, 2));
  console.log(JSON.stringify(output, null, 2));

  const failed = !output.homepage?.status || output.homepage.status >= 400
    || output.health?.health !== 'ok' || output.health?.db !== 'ok'
    || output.tools.some(t => !t.status || t.status >= 400 || t.bootFailure || t.pageErrors.length > 0);
  if (failed) process.exitCode = 1;
} finally {
  await browser.close();
}
