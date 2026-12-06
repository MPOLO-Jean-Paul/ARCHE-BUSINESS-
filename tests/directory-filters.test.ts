import {describe,expect,it} from "vitest";
import {directoryFilters,directoryHref} from "../src/lib/directory-filters";

describe("pagination et filtres de l’annuaire",()=>{
 it("écarte les valeurs ambiguës et les index impraticables",()=>{
  expect(directoryFilters({q:["a","b"],statut:"autre",membres:"2e6",partenaires:"0",adhesions:"9999999999"}))
   .toEqual({q:"",status:"",pages:{membres:1,partenaires:1,adhesions:1}});
 });
 it("conserve les autres pages et encode les filtres",()=>{
  const filters=directoryFilters({q:"  Société & Fils ",statut:"pending",membres:"2",adhesions:"3"});
  expect(directoryHref(filters,"adhesions",1)).toBe("/admin/annuaire?q=Soci%C3%A9t%C3%A9+%26+Fils&statut=pending&membres=2#adhesions");
 });
});
