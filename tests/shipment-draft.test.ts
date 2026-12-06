import {describe,it,expect} from "vitest";import {initial} from "../src/lib/catalog";import {readDraft,draftLink,draftText} from "../src/lib/shipment-draft";const service=(id:string)=>initial.find(x=>x.id===id)!;describe("continuité estimation et devis",()=>{it("conserve le poids valide",()=>{expect(draftLink(service("cargo"),{weight:"35"})).toBe("/devis?service=cargo&weight=35");expect(readDraft(service("cargo"),{weight:"29"})).toEqual({});});it("refuse les valeurs non valides",()=>{expect(readDraft(service("telephone"),{quantity:"1.5"})).toEqual({});expect(readDraft(service("express"),{weight:"Infinity"})).toEqual({});expect(readDraft(service("express"),{weight:["35"]})).toEqual({});});it("conserve les dimensions uniquement complètes",()=>{expect(draftText(service("maritime"),{length:"2",width:"1",height:"1.5"})).toBe("Dimensions : 2 × 1 × 1.5 m");expect(readDraft(service("maritime"),{length:"2",width:"1"})).toEqual({});});});
it("partage les limites de poids, de quantité et de dimensions",()=>{
 expect(readDraft(service("express"),{weight:"0.009"})).toEqual({});
 expect(readDraft(service("express"),{weight:"0.01"})).toEqual({weight:"0.01"});
 expect(readDraft(service("telephone"),{quantity:"1000001"})).toEqual({});
 expect(readDraft(service("telephone"),{quantity:"1000000"})).toEqual({quantity:"1000000"});
 expect(readDraft(service("maritime"),{length:"0.0009",width:"1",height:"1"})).toEqual({});
 expect(readDraft(service("maritime"),{length:"0.001",width:"1",height:"1"})).toEqual({length:"0.001",width:"1",height:"1"});
});
