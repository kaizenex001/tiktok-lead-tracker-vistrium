import { lookup } from "node:dns/promises";
import { createHash } from "node:crypto";
import { cancelCrawlJob, completeCrawlJob, createCrawlJob, deleteCrawlJob, failCrawlJob, findCrawlJobByKey, listCrawlJobs, startCrawlJob } from "@/lib/sqlite";
import { prepareUrlIntake, UnsafeUrlError } from "@/lib/ingestion/url-intake";
import { fetchPublicPage, FetchBoundaryError } from "@/lib/ingestion/bounded-fetch";

export const runtime="nodejs";
export const dynamic="force-dynamic";
const resolver=async(hostname:string)=>(await lookup(hostname,{all:true,verbatim:true})).map(item=>({address:item.address,family:item.family as 4|6}));
function error(message:string,status=400,code?:string){return Response.json({error:message,code},{status})}

export async function GET(){return Response.json({items:listCrawlJobs()})}
export async function POST(request:Request){const value=await request.json().catch(()=>null) as {url?:string}|null;if(!value?.url)return error("A public HTTP or HTTPS URL is required.");try{const intake=await prepareUrlIntake(value.url,resolver);const key=createHash("sha256").update(intake.canonicalUrl).digest("hex");const existing=findCrawlJobByKey(key);if(existing)return Response.json({item:existing,duplicate:true});return Response.json({item:createCrawlJob(value.url,intake.canonicalUrl,key),duplicate:false},{status:201})}catch(reason){if(reason instanceof UnsafeUrlError)return error("That URL is unsafe or cannot be resolved publicly.",400,reason.code);return error("URL validation failed.",500,"validation_failed")}}
export async function PATCH(request:Request){const value=await request.json().catch(()=>null) as {id?:string;action?:"cancel"|"run"}|null;if(!value?.id)return error("Job id is required.");if(value.action==="run"){const started=startCrawlJob(value.id);if(!started)return error("Queued job not found.",404);try{const result=await fetchPublicPage(started.canonicalUrl,resolver);return Response.json({item:completeCrawlJob(started.id,result)})}catch(reason){const code=reason instanceof FetchBoundaryError||reason instanceof UnsafeUrlError?reason.code:"worker_failed";return Response.json({item:failCrawlJob(started.id,code)},{status:422})}}const item=cancelCrawlJob(value.id);return item?Response.json({item}):error("Queued job not found.",404)}
export async function DELETE(request:Request){const id=new URL(request.url).searchParams.get("id");if(!id)return error("Job id is required.");return deleteCrawlJob(id)?new Response(null,{status:204}):error("Job not found.",404)}
