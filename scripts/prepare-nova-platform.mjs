import { cpSync, mkdirSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { readdir } from "node:fs/promises";
const dist=resolve("dist"),appDir=join(dist,"OpenFile");mkdirSync(appDir,{recursive:true});
for(const entry of await readdir(dist,{withFileTypes:true})){if(entry.name==="OpenFile"||entry.name==="portal")continue;cpSync(join(dist,entry.name),join(appDir,entry.name),{recursive:true})}
writeFileSync(join(dist,"index.html"),readFileSync(resolve("portal/index.html"),"utf8"));
const assets=resolve("portal/assets");if(existsSync(assets))cpSync(assets,join(dist,"assets"),{recursive:true});
const pages=resolve("portal/pages");if(existsSync(pages)){for(const page of await readdir(pages,{withFileTypes:true})){if(page.isDirectory())cpSync(join(pages,page.name),join(dist,page.name),{recursive:true})}}
const sqlime=resolve("vendor/sqlime/build");if(existsSync(sqlime)){const target=join(dist,"SQLIME");mkdirSync(target,{recursive:true});cpSync(sqlime,target,{recursive:true});for(const file of ["LICENSE","README.md"]){const src=resolve("vendor/sqlime",file);if(existsSync(src))cpSync(src,join(target,file))}const cname=join(target,"CNAME");if(existsSync(cname))rmSync(cname);console.log("NOVA SQLIME embedded at /NOVA/SQLIME/")}
writeFileSync(join(dist,".nojekyll"),"");console.log("NOVA platform assembled with OpenFile, SQLIME and design assets.");