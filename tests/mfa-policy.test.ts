import {describe,it,expect} from "vitest";
import {requiresMfa} from "../src/lib/mfa-policy";
describe("Politique MFA progressive",()=>{
 it("maintient le MFA administrateur dans tous les modes",()=>{expect(requiresMfa("admin",false,false)).toBe(true);expect(requiresMfa("admin",true,false)).toBe(true);});
 it("exige le second facteur pour chaque agent enrôlé",()=>expect(requiresMfa("agent",true,false)).toBe(true));
 it("prépare une bascule explicite après enrôlement",()=>{expect(requiresMfa("agent",false,false)).toBe(false);expect(requiresMfa("agent",false,true)).toBe(true);});
});
