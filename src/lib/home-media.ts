import "server-only";import {existsSync} from "node:fs";import {join} from "node:path";
export const mediaNames=["hero-retrait","fret-aerien","fret-maritime","cargo","electronique"] as const;
export function homeMediaReady(){return mediaNames.every(n=>existsSync(join(process.cwd(),"public","media",n+".webp")));}