import { describe, expect, it } from "vitest";
import { enqueueUrlIntake, type CrawlJobRepository } from "./crawl-intake";

const resolver = async () => [{ address: "93.184.216.34", family: 4 as const }];
function repository(existing = false) {
  let creates = 0;
  const job = { id: "job-1", workspaceId: "ws-1", inputUrl: "https://example.com/", idempotencyKey: "key-1", status: "queued" as const };
  const value: CrawlJobRepository = {
    async findByIdempotencyKey() { return existing ? job : null; },
    async createQueuedJob(input) { creates += 1; return { ...job, inputUrl: input.intake.canonicalUrl }; },
  };
  return { value, creates: () => creates };
}

describe("crawl intake service", () => {
  it("creates one canonical queued job", async () => {
    const repo = repository();
    await expect(enqueueUrlIntake(repo.value, resolver, { workspaceId: "ws-1", createdBy: "user-1", idempotencyKey: "key-1", url: "https://www.example.com/?utm_source=test" })).resolves.toMatchObject({ duplicate: false, job: { inputUrl: "https://example.com/" } });
    expect(repo.creates()).toBe(1);
  });
  it("returns an existing idempotent job without resolving or creating", async () => {
    const repo = repository(true);
    let resolved = false;
    const result = await enqueueUrlIntake(repo.value, async () => { resolved = true; return []; }, { workspaceId: "ws-1", createdBy: "user-1", idempotencyKey: "key-1", url: "https://example.com" });
    expect(result.duplicate).toBe(true);
    expect(resolved).toBe(false);
    expect(repo.creates()).toBe(0);
  });
});
