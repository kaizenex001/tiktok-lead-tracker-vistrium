import { prepareUrlIntake, type HostResolver, type IntakeResult } from "../lib/ingestion/url-intake";

export type CrawlJob = { id: string; workspaceId: string; inputUrl: string; idempotencyKey: string; status: "queued" };
export interface CrawlJobRepository {
  findByIdempotencyKey(workspaceId: string, idempotencyKey: string): Promise<CrawlJob | null>;
  createQueuedJob(input: { workspaceId: string; createdBy: string; idempotencyKey: string; intake: IntakeResult }): Promise<CrawlJob>;
}

export async function enqueueUrlIntake(repository: CrawlJobRepository, resolveHost: HostResolver, input: { workspaceId: string; createdBy: string; idempotencyKey: string; url: string }) {
  const existing = await repository.findByIdempotencyKey(input.workspaceId, input.idempotencyKey);
  if (existing) return { job: existing, duplicate: true as const };
  const intake = await prepareUrlIntake(input.url, resolveHost);
  const job = await repository.createQueuedJob({ workspaceId: input.workspaceId, createdBy: input.createdBy, idempotencyKey: input.idempotencyKey, intake });
  return { job, duplicate: false as const };
}
