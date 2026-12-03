import type {Metadata} from "next";
export const description="Fret aérien et maritime à Lubumbashi. Consultez les prestations, les tarifs et demandez un devis auprès d’Arche Business.";
export function publicOrigin(){try{const u=new URL(process.env.SITE_URL||"");return ["https:","http:"].includes(u.protocol)?u.origin:null;}catch{return null;}}
export function pageMetadata(title:string,description:string,path:string):Metadata{const base=publicOrigin();return {title,description,alternates:base?{canonical:new URL(path,base).href}:undefined,openGraph:{title:title+" | Arche Business",description,type:"website",locale:"fr_CD",siteName:"Arche Business",url:base?new URL(path,base).href:undefined},twitter:{card:"summary",title,description}};}
