import {describe,it,expect} from "vitest";
import {indexingEnabled,collectionEnabled} from "../src/lib/public-policy";
describe("Drapeaux d’ouverture indépendants",()=>{
 it("ferme par défaut et en cas de valeur inattendue",()=>{for(const v of ["","0","true","yes"]){expect(indexingEnabled(v)).toBe(false);expect(collectionEnabled(v)).toBe(false);}});
 it("permet de préparer l’indexation sans collecte",()=>{expect(indexingEnabled("1")).toBe(true);expect(collectionEnabled("0")).toBe(false);});
 it("permet la recette privée sans indexation",()=>{expect(indexingEnabled("0")).toBe(false);expect(collectionEnabled("1")).toBe(true);});
});
