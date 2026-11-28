import { createLead, deleteLead, listLeads, updateLeadStatus } from "@/lib/sqlite";
import type { ContactStatus, CreateLeadInput } from "@/lib/leads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function error(message: string, status = 400) { return Response.json({ error: message }, { status }); }
function validInput(value: unknown): value is CreateLeadInput {
  if (!value || typeof value !== "object") return false;
  const x = value as Partial<CreateLeadInput>;
  return typeof x.displayName === "string" && x.displayName.trim().length > 1 && typeof x.websiteUrl === "string" && /^https?:\/\//.test(x.websiteUrl) && (x.primaryType === "agency" || x.primaryType === "brand") && Number.isFinite(x.confidence) && Number(x.confidence) >= 0 && Number(x.confidence) <= 100 && Number.isFinite(x.contactScore) && Number(x.contactScore) >= 0 && Number(x.contactScore) <= 100 && (x.status === "contacted" || x.status === "not_contacted") && typeof x.city === "string" && typeof x.countryCode === "string" && typeof x.regionGroup === "string" && Number.isFinite(x.lat) && Number(x.lat) >= -90 && Number(x.lat) <= 90 && Number.isFinite(x.lng) && Number(x.lng) >= -180 && Number(x.lng) <= 180 && typeof x.contactChannel === "string" && typeof x.contactValue === "string" && x.contactValue.trim().length > 2;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  return Response.json({ items: listLeads({ search:query.get("search") || undefined,type:query.get("type") || undefined,status:query.get("status") || undefined,minimumConfidence:Number(query.get("minimumConfidence") || 0) }) });
}

export async function POST(request: Request) {
  const value: unknown = await request.json().catch(() => null);
  if (!validInput(value)) return error("Lead name, public URL, type, valid scores, location, and contact evidence are required.");
  return Response.json({ item: createLead(value) }, { status: 201 });
}

export async function PATCH(request: Request) {
  const value = await request.json().catch(() => null) as { id?: string; status?: ContactStatus } | null;
  if (!value?.id || (value.status !== "contacted" && value.status !== "not_contacted")) return error("Valid lead id and contact status are required.");
  const item = updateLeadStatus(value.id, value.status);
  return item ? Response.json({ item }) : error("Lead not found.", 404);
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return error("Lead id is required.");
  return deleteLead(id) ? new Response(null,{status:204}) : error("Lead not found.",404);
}
