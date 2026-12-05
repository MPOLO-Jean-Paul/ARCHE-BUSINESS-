import {describe,it,expect} from "vitest";
import {candidateCsp} from "../src/lib/csp-policy";
const n="QUJDREVGR0hJSktMTU5PUFFSU1RVVldY";
describe("CSP candidate",()=>{
 it("autorise le nonce sans autoriser tous les scripts inline",()=>{
 const p=candidateCsp(n,false);const script=p.split("; ").find(x=>x.startsWith("script-src"))!;
 expect(script).toContain("'nonce-"+n+"'");expect(script).not.toContain("unsafe-inline");expect(script).toContain("'strict-dynamic'");
 });
 it("maintient les restrictions de cadres administratifs",()=>expect(candidateCsp(n,true)).toContain("frame-src 'none'"));
});
