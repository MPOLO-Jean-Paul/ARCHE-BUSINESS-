export const CONSENT_COOKIE="arche_privacy";
export const PRIVACY_VERSION="2026-12-03";
export const CONSENT_MAX_AGE=180*24*60*60;
export type CookieChoice="necessary"|"preferences";
export function parseChoice(value:string|undefined):CookieChoice|null{return value==="v1.necessary"?"necessary":value==="v1.preferences"?"preferences":null;}
export function readChoice(cookie:string):CookieChoice|null{const item=cookie.split(";").map(s=>s.trim()).find(s=>s.startsWith(CONSENT_COOKIE+"="));return parseChoice(item?.slice(CONSENT_COOKIE.length+1));}
export function consentCookie(choice:CookieChoice,secure:boolean){return CONSENT_COOKIE+"=v1."+choice+"; Path=/; Max-Age="+CONSENT_MAX_AGE+"; SameSite=Lax"+(secure?"; Secure":"");}
