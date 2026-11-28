import {describe,expect,it} from "vitest";
import {classifyCandidate,contactAccessibilityScore} from "./engine";
import type {CandidateFacts} from "./types";
const base:CandidateFacts={identifiableBusiness:true,attributableOfficialSource:true,visibleText:"We provide TikTok Shop management.",pageType:"business",fetchAccessible:true,validPublicContact:true,signals:[]};
describe("admission and classification",()=>{
  it("admits explicit agency evidence",()=>expect(classifyCandidate({...base,signals:["explicit_service"]})).toMatchObject({admission:"accepted",primaryType:"agency",agencyScore:35}));
  it("confirms partner status only from an authoritative directory",()=>expect(classifyCandidate({...base,signals:["partner_directory","case_study"]})).toMatchObject({partnerStatus:"confirmed",agencyScore:40}));
  it("admits an attributable brand storefront",()=>expect(classifyCandidate({...base,signals:["storefront"]})).toMatchObject({primaryType:"brand",brandScore:40}));
  it("flags dual roles and close scores for review",()=>expect(classifyCandidate({...base,signals:["explicit_service","storefront"]})).toMatchObject({admission:"review",dualRole:true}));
  it("rejects a random TikTok mention",()=>expect(classifyCandidate({...base,visibleText:"Follow us on TikTok",signals:["identity_match"]}).reason).toBe("qualifying_keyword_missing"));
  it("rejects job page matches",()=>expect(classifyCandidate({...base,pageType:"job",signals:["explicit_service"]}).reason).toBe("excluded_page_context"));
  it("rejects missing public contacts",()=>expect(classifyCandidate({...base,validPublicContact:false,signals:["explicit_service"]}).reason).toBe("public_contact_missing"));
  it("fails closed when source access is blocked",()=>expect(classifyCandidate({...base,fetchAccessible:false,signals:["explicit_service"]}).reason).toBe("source_inaccessible"));
  it("recognizes localized qualifying copy",()=>expect(classifyCandidate({...base,visibleText:"Wir sind eine TikTok Shop Agentur",signals:["explicit_service"]}).matchedKeywords).toContain("tiktok shop agentur"));
  it("rejects unresolved identity contradictions",()=>expect(classifyCandidate({...base,signals:["explicit_service"],contradiction:true}).reason).toBe("entity_identity_unresolved"));
});
describe("contact accessibility",()=>{it("uses bounded redundancy",()=>expect(contactAccessibilityScore({syntaxValid:true,attributedToOfficialSource:true,sourceReliability:25,roleRelevance:20,freshness:15,independentUsableChannels:9})).toBe(100));it("honors opt-out",()=>expect(contactAccessibilityScore({syntaxValid:true,attributedToOfficialSource:true,sourceReliability:25,roleRelevance:20,freshness:15,independentUsableChannels:2,optedOut:true})).toBe(0))});
