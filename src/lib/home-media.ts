import "server-only";
import {existsSync} from "node:fs";
import {join} from "node:path";
const approvedNames = new Set(["hero-retrait","fret-aerien","fret-maritime","cargo","electronique"]);
/** Priorité aux photos réelles autorisées, puis aux illustrations validées par le propriétaire. */
export function approvedPhoto(name:string):string|undefined {
 if (!approvedNames.has(name)) return;
 const file=name+".webp";
 for(const folder of ["media/photos-approuvees","media"]){
  if(existsSync(join(process.cwd(),"public",folder,file)))return "/"+folder+"/"+file;
 }
}
export function hasIllustrations(){return [...approvedNames].some(name=>approvedPhoto(name)==="/media/"+name+".webp");}
