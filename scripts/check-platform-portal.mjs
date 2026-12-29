import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const required = [
  "dist/index.html",
  "dist/assets/qubera-nova-mark.svg",
  "dist/assets/platform.css",
  "dist/assets/platform.js",
  "dist/assets/nova-design.css",
  "dist/OpenFile/index.html",
  "dist/SQLIME/index.html",
  "dist/AI/index.html",
  "dist/Cloudflare/index.html",
  "dist/CAP/index.html",
  "dist/Workers/index.html",
];
const missing = required.filter((path) => !existsSync(resolve(path)));
if (missing.length) {
  console.error("NOVA portal integrity check failed. Missing output paths:");
  for (const path of missing) console.error(" - " + path);
  process.exit(1);
}
const portal = readFileSync("dist/index.html", "utf8");
const nestedRouteAssets = [
  'href="/assets/qubera-nova-mark.svg"',
  'href="/assets/nova-design.css"',
  'href="/assets/platform.css"',
  'src="/assets/platform.js"',
  'href="/OpenFile/"',
  'href="/SQLIME/"',
  'href="/AI/index.html"',
  'href="/Cloudflare/index.html"',
  'href="/CAP/index.html"',
  'href="/Workers/index.html"',
];
const nestedRouteMissing = nestedRouteAssets.filter((path) => !portal.includes(path));
if (nestedRouteMissing.length) {
  console.error("Nested-route URL check failed:");
  for (const path of nestedRouteMissing) console.error(" - " + path);
  process.exit(1);
}
console.log("PASS root-relative assets and app routes work from nested paths");
const checks = [
  ["QUBERA/NOVA page title", /NOVA by QUBERA/.test(portal)],
  ["QUBERA theme token", /data-theme=["']cloudflare["']/.test(portal)],
  ["NOVA DATABASE product name", /NOVA DATABASE/.test(portal)],
  ["No false live-system badge", !/SYSTEM ONLINE/.test(portal)],
  ["No fabricated progress bar", !/console-progress/.test(portal)],
];
const failed = checks.filter(([, ok]) => !ok);
for (const [label, ok] of checks) console.log((ok ? "PASS " : "FAIL ") + label);
if (failed.length) process.exit(1);
console.log("PASS all portal output paths exist (" + required.length + ")");
