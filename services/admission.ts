import {classifyCandidate} from "../lib/classification/engine";
import type {CandidateFacts,ClassificationResult} from "../lib/classification/types";
import type {Identity} from "../lib/dedupe";

export type SubmissionOrigin="manual"|"scraper"|"import"|"mcp";
export type CandidateSubmission={idempotencyKey:string;origin:SubmissionOrigin;identity:Identity;facts:CandidateFacts};
export type AdmissionOutcome={classification:ClassificationResult;state:"promoted"|"review"|"rejected"|"duplicate";leadId?:string};
export interface AdmissionRepository{findExactDuplicate(identity:Identity):Promise<string|null>;saveCandidate(submission:CandidateSubmission,result:ClassificationResult):Promise<void>;promoteCandidate(submission:CandidateSubmission,result:ClassificationResult):Promise<string>}

export async function submitThroughAdmissionGate(repository:AdmissionRepository,submission:CandidateSubmission):Promise<AdmissionOutcome>{
  const duplicate=await repository.findExactDuplicate(submission.identity);
  const classification=classifyCandidate(submission.facts);
  if(duplicate)return{classification,state:"duplicate",leadId:duplicate};
  if(classification.admission!=="accepted"){await repository.saveCandidate(submission,classification);return{classification,state:classification.admission}}
  const leadId=await repository.promoteCandidate(submission,classification);
  return{classification,state:"promoted",leadId};
}
