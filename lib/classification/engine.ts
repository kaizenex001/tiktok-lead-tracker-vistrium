import type { CandidateFacts, ClassificationResult, ContactFacts, SignalFamily } from "./types";

export const RULE_VERSION="1.0.0" as const;
const keywords=["tiktok shop","tiktok shop partner","tiktok shop agency","affiliate management","creator seeding","gmv max","seller center","livestream commerce","shop management","official shop","shop now on tiktok","tiktok shop storefront","tiktok shop agentur","agence tiktok shop","agencia tiktok shop","toko tiktok shop","kedai tiktok shop"];
const excludedPages=new Set(["job","directory","news","personal"]);
const agencyWeights:Partial<Record<SignalFamily,number>>={explicit_service:35,partner_directory:25,case_study:15,shop_operations:15,agency_corroboration:10};
const brandWeights:Partial<Record<SignalFamily,number>>={storefront:40,shop_announcement:25,identity_match:15,recent_commerce:10,brand_corroboration:10};
const score=(signals:SignalFamily[],weights:Partial<Record<SignalFamily,number>>,contradiction=false)=>Math.max(0,Math.min(100,[...new Set(signals)].reduce((sum,s)=>sum+(weights[s]??0),0)-(contradiction?20:0)));

export function classifyCandidate(facts:CandidateFacts):ClassificationResult{
  const base={agencyScore:0,brandScore:0,primaryType:"unknown" as const,dualRole:false,partnerStatus:"unverified" as const,ruleVersion:RULE_VERSION,matchedKeywords:[]};
  if(!facts.fetchAccessible)return{...base,admission:"rejected",reason:"source_inaccessible"};
  if(!facts.identifiableBusiness)return{...base,admission:"rejected",reason:"business_identity_missing"};
  if(!facts.attributableOfficialSource)return{...base,admission:"rejected",reason:"official_source_missing"};
  if(excludedPages.has(facts.pageType??"business"))return{...base,admission:"rejected",reason:"excluded_page_context"};
  const text=facts.visibleText.toLocaleLowerCase();
  const matchedKeywords=keywords.filter(k=>text.includes(k));
  if(!matchedKeywords.length)return{...base,admission:"rejected",reason:"qualifying_keyword_missing"};
  if(!facts.validPublicContact)return{...base,matchedKeywords,admission:"rejected",reason:"public_contact_missing"};
  const agencyScore=score(facts.signals,agencyWeights,facts.contradiction);
  const brandScore=score(facts.signals,brandWeights,facts.contradiction);
  if(facts.contradiction)return{...base,matchedKeywords,agencyScore,brandScore,admission:"rejected",reason:"entity_identity_unresolved"};
  if(Math.max(agencyScore,brandScore)<25)return{...base,matchedKeywords,agencyScore,brandScore,admission:"rejected",reason:"classification_evidence_insufficient"};
  const dualRole=agencyScore>=25&&brandScore>=25;
  const tie=Math.abs(agencyScore-brandScore)<=10;
  const primaryType=agencyScore>brandScore?"agency":brandScore>agencyScore?"brand":"unknown";
  const partnerStatus=facts.signals.includes("partner_directory")?"confirmed":facts.selfClaimsPartner?"claimed":"unverified";
  return{admission:tie?"review":"accepted",agencyScore,brandScore,primaryType,dualRole,partnerStatus,ruleVersion:RULE_VERSION,matchedKeywords};
}

export function contactAccessibilityScore(facts:ContactFacts){
  if(facts.optedOut)return 0;
  const validity=(facts.syntaxValid?15:0)+(facts.attributedToOfficialSource?15:0);
  const redundancy=Math.min(10,Math.max(0,facts.independentUsableChannels-1)*5);
  return Math.min(100,validity+facts.sourceReliability+facts.roleRelevance+facts.freshness+redundancy);
}
