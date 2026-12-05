import "server-only";
import {existsSync} from "node:fs";
import {join} from "node:path";
const approvedNames = new Set(["hero-retrait","fret-aerien","fret-maritime","cargo","electronique"]);
/** Seulement les photographies réelles autorisées ; sinon le composant affiche un pictogramme. */
export function approvedPhoto(name:string):string|undefined {
 if (!approvedNames.has(name)) return;
 const file=name+".webp";
 const folder="media/photos-approuvees";
 if(existsSync(join(process.cwd(),"public",folder,file)))return "/"+folder+"/"+file;
}
