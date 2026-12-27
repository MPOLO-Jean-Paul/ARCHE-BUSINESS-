import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, relative } from "node:path";

const root=".next", staticRoot=join(root,"static");
function files(dir) { return readdirSync(dir,{withFileTypes:true}).flatMap(x=>x.isDirectory()?files(join(dir,x.name)):[join(dir,x.name)]); }
const assetName = /(?:\/_next\/)?(static\/[a-zA-Z0-9_.\/-]+\.(?:js|css|woff2?|ttf|otf|png|webp|svg|avif|ico|jpg|jpeg))(?![a-zA-Z0-9_.-])/g;
const privateLink = /(?:\/admin(?:\/|["'\x60\s?]|$)|\/api\/admin(?:\/|["'\x60\s?]|$)|admin-arche\.jp-services\.org)/i;
const all = files(staticRoot).map(p=>relative(root,p).replaceAll("\\","/"));
const allowed = new Set();
function collect(content) {
  for(const m of content.matchAll(assetName)) if(existsSync(join(root,m[1]))) allowed.add(m[1]);
}
collect(readFileSync(join(root,"build-manifest.json"),"utf8").split('"pagesChunkGroupBootstrapParams"')[0]);
for(const path of files(join(root,"server/app"))) {
  const rel=relative(join(root,"server/app"),path);
  if(/^(?:admin|api\/admin)(?:\/|$)/.test(rel)) continue;
  if(/(?:_client-reference-manifest\.js|\/(?:build-manifest|next-font-manifest|react-loadable-manifest)\.json)$/.test(rel)) collect(readFileSync(path,"utf8"));
}
// Follow any lazy chunks named in the public CSS/JS, including font URLs.
let previous=0;
while(previous!==allowed.size){
  previous=allowed.size;
  for(const path of [...allowed]){
    if(!/\.(?:js|css)$/.test(path))continue;
    const content=readFileSync(join(root,path),"utf8");
    if(privateLink.test(content)) throw Error("Lien privé dans un asset public: "+path);
    collect(content);
    // CSS or Turbopack may use short relative chunk and media paths.
    for(const name of all) {
      const leaf=name.split("/").at(-1);
      if(leaf && /\.(?:js|css|woff2?|ttf|otf|svg|png|webp|avif|jpg|jpeg)$/.test(leaf) && content.includes(leaf)) allowed.add(name);
    }
  }
}
if(!allowed.size) throw Error("Graphe public absent");
if(!all.some(p=>p.endsWith(".js")&&!allowed.has(p))) throw Error("Aucun chunk privé détecté");
writeFileSync(join(root,"arche-public-assets.json"),JSON.stringify([...allowed].sort()));
console.log("Graphe de livraison : "+allowed.size+" ressources publiques / "+all.length+" ressources générées.");
