import { request as httpRequest } from "node:http";
import { request as httpsRequest } from "node:https";
import type { CrawlResult } from "../leads";
import { prepareUrlIntake, type HostResolver } from "./url-intake";

const MAX_BYTES=1_000_000;
const MAX_REDIRECTS=3;
const TIMEOUT_MS=10_000;
const KEYWORDS=["TikTok Shop","TikTok Shop Partner","TikTok Shop agency","affiliate management","creator seeding","GMV Max","livestream commerce","shop management","official shop","TikTok Shop Agentur","agence TikTok Shop","agencia TikTok Shop","toko TikTok Shop","kedai TikTok Shop"];

export class FetchBoundaryError extends Error { constructor(public readonly code:"redirect_limit"|"redirect_missing"|"http_error"|"invalid_mime"|"response_too_large"|"timeout"|"network_error"){super(code);this.name="FetchBoundaryError"} }
export type RawPage={status:number;headers:Record<string,string|undefined>;body:string};
export type PageTransport=(url:URL,address:string)=>Promise<RawPage>;

export const pinnedPageTransport:PageTransport=(url,address)=>new Promise((resolve,reject)=>{
  const secure=url.protocol==="https:";const request=(secure?httpsRequest:httpRequest)({protocol:url.protocol,hostname:address,port:url.port||undefined,path:`${url.pathname}${url.search}`,method:"GET",servername:secure?url.hostname:undefined,rejectUnauthorized:true,headers:{host:url.host,"user-agent":"VistriumLeadTracker/0.1 (+local development)",accept:"text/html,application/xhtml+xml","accept-encoding":"identity"}},response=>{
    const chunks:Buffer[]=[];let bytes=0;response.on("data",(chunk:Buffer)=>{bytes+=chunk.length;if(bytes>MAX_BYTES){request.destroy(new FetchBoundaryError("response_too_large"));return}chunks.push(chunk)});response.on("end",()=>resolve({status:response.statusCode||0,headers:{location:response.headers.location,"content-type":response.headers["content-type"]},body:Buffer.concat(chunks).toString("utf8")}))});
  request.setTimeout(TIMEOUT_MS,()=>request.destroy(new FetchBoundaryError("timeout")));request.on("error",reason=>reject(reason instanceof FetchBoundaryError?reason:new FetchBoundaryError("network_error")));request.end();
});

function decode(value:string){return value.replace(/&nbsp;/gi," ").replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&lt;/gi,"<").replace(/&gt;/gi,">")}
function content(html:string){return decode(html.replace(/<!--[\s\S]*?-->/g," ").replace(/<(script|style|noscript|svg)[^>]*>[\s\S]*?<\/\1>/gi," ").replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim())}
function matchFirst(html:string,pattern:RegExp){return decode(html.match(pattern)?.[1]?.replace(/\s+/g," ").trim()||"")}
function metaDescription(html:string){for(const match of html.matchAll(/<meta\b[^>]*>/gi)){const tag=match[0];const identity=tag.match(/(?:name|property)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();if(identity!=="description"&&identity!=="og:description")continue;const value=tag.match(/content\s*=\s*["']([^"']*)["']/i)?.[1];if(value)return decode(value.replace(/\s+/g," ").trim())}return""}
export function extractPageResult(html:string,finalUrl:string,observedAt=new Date().toISOString()):CrawlResult{
  const visible=content(html);const title=matchFirst(html,/<title[^>]*>([\s\S]*?)<\/title>/i);const description=metaDescription(html);
  const keywordHits=KEYWORDS.filter(keyword=>new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"),"i").test(visible));
  const contacts=[...html.matchAll(/mailto:([^"'?#\s>]+)/gi)].map(match=>decodeURIComponent(match[1]).toLowerCase()).concat([...visible.matchAll(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi)].map(match=>match[0].toLowerCase()));
  return{finalUrl,title:title||new URL(finalUrl).hostname,description,textExcerpt:visible.slice(0,600),keywordHits:[...new Set(keywordHits)],contactHints:[...new Set(contacts)].slice(0,10),observedAt};
}

export async function fetchPublicPage(input:string,resolveHost:HostResolver,transport:PageTransport=pinnedPageTransport){let current=input;for(let redirects=0;redirects<=MAX_REDIRECTS;redirects++){const intake=await prepareUrlIntake(current,resolveHost);const url=new URL(intake.canonicalUrl);const response=await transport(url,intake.addresses[0].address);if(response.status>=300&&response.status<400){if(redirects===MAX_REDIRECTS)throw new FetchBoundaryError("redirect_limit");if(!response.headers.location)throw new FetchBoundaryError("redirect_missing");current=new URL(response.headers.location,url).toString();continue}if(response.status<200||response.status>=300)throw new FetchBoundaryError("http_error");if(!/^text\/html\b|^application\/xhtml\+xml\b/i.test(response.headers["content-type"]||""))throw new FetchBoundaryError("invalid_mime");if(Buffer.byteLength(response.body)>MAX_BYTES)throw new FetchBoundaryError("response_too_large");return extractPageResult(response.body,url.toString())}throw new FetchBoundaryError("redirect_limit")}
