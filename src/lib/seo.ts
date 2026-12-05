import type {Metadata} from "next";
import {indexingEnabled} from "./public-policy";
export const CANONICAL_ORIGIN="https://arche.jp-services.org";
export const description="Fret aérien et maritime à Lubumbashi. Consultez les prestations, les tarifs et demandez un devis auprès d’Arche Business.";
/** Le nom de référence est une décision propriétaire, jamais déduit de Host ou du domaine de prévisualisation. */
export function publicOrigin(){return indexingEnabled()?CANONICAL_ORIGIN:null;}
export function pageMetadata(title:string,description:string,path:string):Metadata{const base=publicOrigin();return {title,description,alternates:base?{canonical:new URL(path,base).href}:undefined,openGraph:{title:title+" | Arche Business",description,type:"website",locale:"fr_CD",siteName:"Arche Business",url:base?new URL(path,base).href:undefined},twitter:{card:"summary",title,description}};}
