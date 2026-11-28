export type Identity={canonicalDomain?:string|null;socialIds?:string[];contacts?:string[];displayName:string;countryCode?:string|null;city?:string|null};
export type DedupeResult={kind:"exact"|"possible"|"none";reason?:"domain"|"social"|"contact"|"name_location"};
const grams=(s:string)=>{const p=`  ${s} `;return new Set(Array.from({length:Math.max(0,p.length-2)},(_,i)=>p.slice(i,i+3)))};
export function nameSimilarity(a:string,b:string){const x=grams(a),y=grams(b);if(!x.size&&!y.size)return 1;let overlap=0;for(const g of x)if(y.has(g))overlap++;return 2*overlap/(x.size+y.size)}
export function compareIdentity(candidate:Identity,existing:Identity):DedupeResult{
  if(candidate.canonicalDomain&&existing.canonicalDomain&&candidate.canonicalDomain===existing.canonicalDomain)return{kind:"exact",reason:"domain"};
  if(candidate.socialIds?.some(x=>existing.socialIds?.includes(x)))return{kind:"exact",reason:"social"};
  if(candidate.contacts?.some(x=>existing.contacts?.includes(x)))return{kind:"exact",reason:"contact"};
  const sameLocation=candidate.countryCode===existing.countryCode&&candidate.city?.toLocaleLowerCase()===existing.city?.toLocaleLowerCase();
  if(sameLocation&&nameSimilarity(normalizeBusinessName(candidate.displayName),normalizeBusinessName(existing.displayName))>=.72)return{kind:"possible",reason:"name_location"};
  return{kind:"none"};
}
import {normalizeBusinessName} from "./normalization";
