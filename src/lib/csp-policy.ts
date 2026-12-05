export function cspExperimentEnabled(){return process.env.CSP_NONCE_REPORT_ONLY==="1";}
export function candidateCsp(nonce:string,admin:boolean){
 if(!/^[A-Za-z0-9+/=]{24,128}$/.test(nonce))throw Error("Nonce invalide");
 return ["default-src 'self'","base-uri 'self'","object-src 'none'","frame-ancestors 'none'",admin?"frame-src 'none'":"frame-src https://www.google.com/maps https://www.google.com/maps/ https://maps.google.com/maps","form-action 'self'","img-src 'self' data: blob:","font-src 'self' data:","style-src 'self' 'unsafe-inline'","script-src 'self' 'nonce-"+nonce+"' 'strict-dynamic'","connect-src 'self'","worker-src 'self' blob:"].join("; ");
}
