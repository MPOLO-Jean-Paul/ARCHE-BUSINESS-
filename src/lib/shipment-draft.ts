import {estimate,type Service} from "./catalog";

export type ShipmentDraft={weight?:string;quantity?:string;length?:string;width?:string;height?:string};
export const MAX_SHIPMENT_FIELD=1_000_000;
export const MIN_WEIGHT=0.01;
export const MIN_DIMENSION=0.001;
type Field=keyof ShipmentDraft;
const dimensions=["length","width","height"] as const;

export function shipmentNumber(raw:unknown):number|null{
 if(typeof raw==="string"&&(raw.length>24||!/^\d+(?:\.\d+)?$/.test(raw)))return null;
 if(typeof raw!=="number"&&typeof raw!=="string")return null;
 const n=Number(raw);
 return Number.isFinite(n)&&n>0&&n<=MAX_SHIPMENT_FIELD?n:null;
}

export function shipmentInputs(s:Service|undefined,raw:Record<string,unknown>):{amount:number;values:ShipmentDraft}|null{
 if(!s?.unit)return null;
 const fields:readonly Field[]=s.unit==="kg"?["weight"]:s.unit==="piece"?["quantity"]:dimensions;
 const nums:Partial<Record<Field,number>>={};
 const values:ShipmentDraft={};
 for(const key of fields){
  const n=shipmentNumber(raw[key]);
  if(n===null||(key==="quantity"&&!Number.isSafeInteger(n))||(key==="weight"&&n<Math.max(MIN_WEIGHT,s.minimum??0))||(dimensions.some(d=>d===key)&&n<MIN_DIMENSION))return null;
  nums[key]=n;
  values[key]=String(n);
 }
 const amount=nums.weight??nums.quantity??nums.length!*nums.width!*nums.height!;
 return {amount,values};
}

export function readDraft(s:Service|undefined,raw:Record<string,unknown>):ShipmentDraft{
 const input=shipmentInputs(s,raw);
 return s&&input&&estimate(s,input.amount)!==null?input.values:{};
}
export function draftLink(s:Service,raw:ShipmentDraft){return "/devis?"+new URLSearchParams({service:s.id,...readDraft(s,raw)}).toString();}
export function draftText(s:Service|undefined,d:ShipmentDraft){const clean=readDraft(s,d);return clean.weight?"Poids : "+clean.weight+" kg":clean.quantity?"Quantité : "+clean.quantity+" pièce(s)":clean.length?"Dimensions : "+[clean.length,clean.width,clean.height].join(" × ")+" m":"";}
