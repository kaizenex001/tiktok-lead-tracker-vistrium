const trackingKeys = /^(utm_.+|gclid|fbclid|mc_cid|mc_eid|ref|referrer)$/i;
const dialingCodes: Record<string,string> = {US:"1",CA:"1",GB:"44",PH:"63",SG:"65",MY:"60",ID:"62",TH:"66",VN:"84",DE:"49",FR:"33",ES:"34"};

export function canonicalDomain(input:string){const value=input.includes("://")?input:`https://${input}`;const host=new URL(value).hostname.toLowerCase().replace(/\.$/,"");return host.replace(/^www\./,"")}
export function canonicalUrl(input:string){const url=new URL(input);url.hash="";url.hostname=canonicalDomain(url.hostname);for(const key of [...url.searchParams.keys()])if(trackingKeys.test(key))url.searchParams.delete(key);url.searchParams.sort();if(url.pathname!=="/")url.pathname=url.pathname.replace(/\/+$/,"");return url.toString()}
export function normalizeEmail(value:string){return value.trim().toLocaleLowerCase()}
export function normalizePhone(value:string,countryCode?:string){const trimmed=value.trim();const hasPlus=trimmed.startsWith("+");const digits=trimmed.replace(/\D/g,"");if(hasPlus)return digits.length>=8&&digits.length<=15?`+${digits}`:null;if(!countryCode||!dialingCodes[countryCode.toUpperCase()])return null;const local=digits.replace(/^0+/,"");const result=`+${dialingCodes[countryCode.toUpperCase()]}${local}`;return result.length>=9&&result.length<=16?result:null}
export function normalizeBusinessName(value:string){return value.normalize("NFKC").toLocaleLowerCase().replace(/&/g," and ").replace(/[^\p{L}\p{N}]+/gu," ").replace(/\b(ltd|limited|llc|inc|corp|corporation|company|co)\b/g,"").replace(/\s+/g," ").trim()}
export function normalizeSocial(value:string){const url=value.includes("://")?new URL(value):null;const raw=url?url.pathname:value;return raw.replace(/^\/+|\/+$/g,"").replace(/^@/,"").toLocaleLowerCase()}
