import "server-only";
import {existsSync} from "node:fs";
import {join} from "node:path";

const approvedNames = new Set(["hero-retrait","fret-aerien","fret-maritime","cargo","electronique"]);

export function approvedPhoto(name:string):string|undefined {
 if (!approvedNames.has(name)) return;
 const file = name + ".webp";
 if (existsSync(join(process.cwd(),"public","media","photos-approuvees",file))) {
  return "/media/photos-approuvees/" + file;
 }
}
