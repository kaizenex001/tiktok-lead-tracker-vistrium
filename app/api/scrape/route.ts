import {
  createScrapeBatch,
  getLatestScrapeBatch,
  getScrapeBatch,
  listLatestScrapeCandidates,
  processScrapeBatch,
} from "@/lib/sqlite";
import { loadScrapeCandidates } from "@/lib/scrape-sources";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  return Response.json({
    item: id ? getScrapeBatch(id) : getLatestScrapeBatch(),
    candidates: id ? [] : listLatestScrapeCandidates(),
  });
}
export async function POST(request: Request) {
  const value = (await request.json().catch(() => ({}))) as { id?: string };
  if (value.id) {
    const item = processScrapeBatch(value.id);
    return item
      ? Response.json({ item })
      : Response.json({ error: "Scrape batch not found." }, { status: 404 });
  }
  const item = createScrapeBatch(loadScrapeCandidates());
  return Response.json({ item }, { status: 201 });
}
