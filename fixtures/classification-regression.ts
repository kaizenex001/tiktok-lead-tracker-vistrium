import type {CandidateFacts} from "@/lib/classification/types";
export const DEVELOPMENT_ONLY_CLASSIFICATION_FIXTURES:{name:string;facts:CandidateFacts;expected:string}[]=[
  {name:"positive agency",facts:{identifiableBusiness:true,attributableOfficialSource:true,visibleText:"TikTok Shop agency",fetchAccessible:true,validPublicContact:true,signals:["explicit_service"]},expected:"accepted"},
  {name:"brand storefront",facts:{identifiableBusiness:true,attributableOfficialSource:true,visibleText:"Official TikTok Shop storefront",fetchAccessible:true,validPublicContact:true,signals:["storefront"]},expected:"accepted"},
  {name:"job listing",facts:{identifiableBusiness:true,attributableOfficialSource:true,visibleText:"TikTok Shop role",pageType:"job",fetchAccessible:true,validPublicContact:true,signals:["explicit_service"]},expected:"rejected"},
];
