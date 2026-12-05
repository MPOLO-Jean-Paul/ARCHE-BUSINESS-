import {randomBytes} from "node:crypto";
import {NextRequest,NextResponse} from "next/server";
import {candidateCsp,cspExperimentEnabled} from "./lib/csp-policy";
export function proxy(request:NextRequest){
 if(!cspExperimentEnabled())return NextResponse.next();
 const nonce=randomBytes(24).toString("base64");
 const path=request.nextUrl.pathname;
 const policy=candidateCsp(nonce,path==="/admin"||path.startsWith("/admin/"));
 // Remplace les valeurs entrantes : seul le serveur décide du nonce.
 const headers=new Headers(request.headers);
 headers.set("x-arche-csp-nonce",nonce);
 headers.set("Content-Security-Policy",policy);
 const response=NextResponse.next({request:{headers}});
 // La politique existante appliquée par next.config.ts reste intacte.
 response.headers.set("Content-Security-Policy-Report-Only",policy);
 response.headers.set("Cache-Control","private, no-store");
 return response;
}
export const config={matcher:["/","/services/:path*","/tarifs","/devis","/contact","/a-propos","/partenariat","/confidentialite","/cookies","/donnees","/securite","/admin/:path*"]};
