import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";

const dist = resolve("dist");
const appDir = join(dist, "OpenFile");
mkdirSync(appDir, { recursive: true });

// Preserve the complete OpenFile build under its own route before installing the NOVA hub.
for (const entry of (await import("node:fs/promises")).readdir(dist, { withFileTypes: true }).then(x => x)) {
  if (entry.name === "OpenFile") continue;
  cpSync(join(dist, entry.name), join(appDir, entry.name), { recursive: true });
}

const portal = readFileSync(resolve("portal/index.html"), "utf8");
writeFileSync(join(dist, "index.html"), portal);
const sqlimeBuild = resolve("vendor/sqlime/build");
if (existsSync(sqlimeBuild)) {
  const sqlimeDir = join(dist, "SQLIME");
  mkdirSync(sqlimeDir, { recursive: true });
  cpSync(sqlimeBuild, sqlimeDir, { recursive: true });
  const cname = join(sqlimeDir, "CNAME");
  if (existsSync(cname)) rmSync(cname);
  console.log("NOVA SQLIME copied to /NOVA/SQLIME/.");
}

writeFileSync(join(dist, ".nojekyll"), "");
console.log("NOVA portal assembled; NOVA FILE is available at /NOVA/OpenFile/.");
