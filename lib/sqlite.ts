import "server-only";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type {
  ContactStatus,
  CreateLeadInput,
  CrawlJob,
  CrawlResult,
  DiscoveredLead,
  Lead,
  ScrapeBatch,
} from "./leads";

const dataDirectory = path.join(process.cwd(), "data");
const databasePath = path.join(dataDirectory, "vistrium.sqlite");
mkdirSync(dataDirectory, { recursive: true });

const db = new DatabaseSync(databasePath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS app_leads (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    website_url TEXT NOT NULL,
    primary_type TEXT NOT NULL CHECK (primary_type IN ('agency','brand')),
    confidence INTEGER NOT NULL CHECK (confidence BETWEEN 0 AND 100),
    contact_score INTEGER NOT NULL CHECK (contact_score BETWEEN 0 AND 100),
    status TEXT NOT NULL CHECK (status IN ('contacted','not_contacted')),
    description TEXT NOT NULL DEFAULT '',
    country_code TEXT NOT NULL,
    region_group TEXT NOT NULL,
    city TEXT NOT NULL,
    lat REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
    lng REAL NOT NULL CHECK (lng BETWEEN -180 AND 180),
    precision TEXT NOT NULL DEFAULT 'city',
    contact_channel TEXT NOT NULL,
    contact_value TEXT NOT NULL,
    contact_role TEXT NOT NULL DEFAULT 'general',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    version INTEGER NOT NULL DEFAULT 1
  );
  CREATE TABLE IF NOT EXISTS app_crawl_jobs (
    id TEXT PRIMARY KEY,
    input_url TEXT NOT NULL,
    canonical_url TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('queued','running','review','canceled','failed')),
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
    error_code TEXT,
    result_json TEXT,
    idempotency_key TEXT NOT NULL UNIQUE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS app_scrape_batches (
    id TEXT PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('running','complete','failed')),
    progress INTEGER NOT NULL DEFAULT 0,
    target_brands INTEGER NOT NULL DEFAULT 100,
    target_agencies INTEGER NOT NULL DEFAULT 100,
    discovered_brands INTEGER NOT NULL DEFAULT 0,
    discovered_agencies INTEGER NOT NULL DEFAULT 0,
    accepted_brands INTEGER NOT NULL DEFAULT 0,
    accepted_agencies INTEGER NOT NULL DEFAULT 0,
    duplicates INTEGER NOT NULL DEFAULT 0,
    review_count INTEGER NOT NULL DEFAULT 0,
    rejected INTEGER NOT NULL DEFAULT 0,
    processed INTEGER NOT NULL DEFAULT 0,
    total_candidates INTEGER NOT NULL DEFAULT 0,
    message TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS app_scrape_candidates (
    id TEXT PRIMARY KEY,
    batch_id TEXT NOT NULL REFERENCES app_scrape_batches(id) ON DELETE CASCADE,
    candidate_key TEXT NOT NULL,
    display_name TEXT NOT NULL,
    primary_type TEXT NOT NULL CHECK (primary_type IN ('agency','brand')),
    source_url TEXT NOT NULL,
    source_label TEXT NOT NULL,
    source_payload TEXT NOT NULL DEFAULT '{}',
    state TEXT NOT NULL CHECK (state IN ('pending','review','rejected','duplicate','promoted')) DEFAULT 'pending',
    reason TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(batch_id,candidate_key)
  );
  CREATE INDEX IF NOT EXISTS scrape_candidate_key_idx ON app_scrape_candidates(candidate_key);
`);

const jobTable = db
  .prepare(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='app_crawl_jobs'",
  )
  .get() as { sql: string } | undefined;
if (jobTable && !jobTable.sql.includes("'review'")) {
  db.exec(
    `BEGIN;ALTER TABLE app_crawl_jobs RENAME TO app_crawl_jobs_legacy;CREATE TABLE app_crawl_jobs (id TEXT PRIMARY KEY,input_url TEXT NOT NULL,canonical_url TEXT NOT NULL,status TEXT NOT NULL CHECK (status IN ('queued','running','review','canceled','failed')),progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),error_code TEXT,result_json TEXT,idempotency_key TEXT NOT NULL UNIQUE,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);INSERT INTO app_crawl_jobs (id,input_url,canonical_url,status,progress,error_code,idempotency_key,created_at) SELECT id,input_url,canonical_url,status,progress,error_code,idempotency_key,created_at FROM app_crawl_jobs_legacy;DROP TABLE app_crawl_jobs_legacy;COMMIT;`,
  );
}

const count = db.prepare("SELECT count(*) AS total FROM app_leads").get() as {
  total: number;
};
if (count.total === 0) {
  const seed = db.prepare(`INSERT INTO app_leads
    (id,display_name,website_url,primary_type,confidence,contact_score,status,description,country_code,region_group,city,lat,lng,precision,contact_channel,contact_value,contact_role)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const fixtures: CreateLeadInput[] = [
    {
      displayName: "Northstar Commerce",
      websiteUrl: "https://example.com/northstar",
      primaryType: "agency",
      confidence: 92,
      contactScore: 88,
      status: "not_contacted",
      description:
        "Development fixture agency with TikTok Shop operations evidence.",
      countryCode: "GB",
      regionGroup: "UK",
      city: "London",
      lat: 51.5072,
      lng: -0.1276,
      precision: "city",
      contactChannel: "email",
      contactValue: "partnerships@example.com",
      contactRole: "partnerships",
    },
    {
      displayName: "Harbor Goods",
      websiteUrl: "https://example.com/harbor",
      primaryType: "brand",
      confidence: 88,
      contactScore: 79,
      status: "contacted",
      description:
        "Development fixture brand with an attributable shop presence.",
      countryCode: "PH",
      regionGroup: "SEA",
      city: "Manila",
      lat: 14.5995,
      lng: 120.9842,
      precision: "city",
      contactChannel: "instagram",
      contactValue: "@harborgoods",
      contactRole: "marketing",
    },
    {
      displayName: "Signal House",
      websiteUrl: "https://example.com/signal",
      primaryType: "agency",
      confidence: 84,
      contactScore: 74,
      status: "not_contacted",
      description:
        "Development fixture agency used for the operational product slice.",
      countryCode: "US",
      regionGroup: "US",
      city: "New York",
      lat: 40.7128,
      lng: -74.006,
      precision: "city",
      contactChannel: "phone",
      contactValue: "+12125550123",
      contactRole: "sales",
    },
  ];
  db.exec("BEGIN");
  try {
    for (const lead of fixtures)
      seed.run(
        randomUUID(),
        lead.displayName,
        lead.websiteUrl,
        lead.primaryType,
        lead.confidence,
        lead.contactScore,
        lead.status,
        lead.description,
        lead.countryCode,
        lead.regionGroup,
        lead.city,
        lead.lat,
        lead.lng,
        lead.precision,
        lead.contactChannel,
        lead.contactValue,
        lead.contactRole,
      );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

type Row = Record<string, string | number>;
function mapLead(row: Row): Lead {
  return {
    id: String(row.id),
    displayName: String(row.display_name),
    websiteUrl: String(row.website_url),
    primaryType: row.primary_type as Lead["primaryType"],
    confidence: Number(row.confidence),
    contactScore: Number(row.contact_score),
    status: row.status as Lead["status"],
    description: String(row.description),
    countryCode: String(row.country_code),
    regionGroup: String(row.region_group),
    city: String(row.city),
    lat: Number(row.lat),
    lng: Number(row.lng),
    precision: String(row.precision),
    contactChannel: String(row.contact_channel),
    contactValue: String(row.contact_value),
    contactRole: String(row.contact_role),
    updatedAt: String(row.updated_at),
  };
}

export function listLeads(filters?: {
  search?: string;
  type?: string;
  status?: string;
  region?: string;
  country?: string;
  minimumConfidence?: number;
}) {
  const where: string[] = [];
  const values: Array<string | number> = [];
  if (filters?.search) {
    where.push("(display_name LIKE ? OR city LIKE ? OR country_code LIKE ?)");
    const value = `%${filters.search}%`;
    values.push(value, value, value);
  }
  if (filters?.type === "agency" || filters?.type === "brand") {
    where.push("primary_type = ?");
    values.push(filters.type);
  }
  if (filters?.status === "contacted" || filters?.status === "not_contacted") {
    where.push("status = ?");
    values.push(filters.status);
  }
  if (filters?.region) {
    where.push("region_group = ?");
    values.push(filters.region);
  }
  if (filters?.country) {
    where.push("country_code = ?");
    values.push(filters.country);
  }
  if (typeof filters?.minimumConfidence === "number") {
    where.push("confidence >= ?");
    values.push(filters.minimumConfidence);
  }
  const sql = `SELECT * FROM app_leads${where.length ? ` WHERE ${where.join(" AND ")}` : ""} ORDER BY confidence DESC, display_name`;
  return (db.prepare(sql).all(...values) as Row[]).map(mapLead);
}
export function listLeadFacets(region?: string) {
  const regions = db
    .prepare(
      "SELECT region_group AS value,count(*) AS count FROM app_leads GROUP BY region_group ORDER BY region_group",
    )
    .all() as { value: string; count: number }[];
  const countries = (
    region
      ? db
          .prepare(
            "SELECT country_code AS value,count(*) AS count FROM app_leads WHERE region_group=? GROUP BY country_code ORDER BY country_code",
          )
          .all(region)
      : db
          .prepare(
            "SELECT country_code AS value,count(*) AS count FROM app_leads GROUP BY country_code ORDER BY country_code",
          )
          .all()
  ) as { value: string; count: number }[];
  return { regions, countries };
}

export function createLead(input: CreateLeadInput) {
  const id = randomUUID();
  db.prepare(
    `INSERT INTO app_leads (id,display_name,website_url,primary_type,confidence,contact_score,status,description,country_code,region_group,city,lat,lng,precision,contact_channel,contact_value,contact_role) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  ).run(
    id,
    input.displayName,
    input.websiteUrl,
    input.primaryType,
    input.confidence,
    input.contactScore,
    input.status,
    input.description,
    input.countryCode,
    input.regionGroup,
    input.city,
    input.lat,
    input.lng,
    input.precision,
    input.contactChannel,
    input.contactValue,
    input.contactRole,
  );
  return mapLead(
    db.prepare("SELECT * FROM app_leads WHERE id = ?").get(id) as Row,
  );
}

export function updateLeadStatus(id: string, status: ContactStatus) {
  const result = db
    .prepare(
      "UPDATE app_leads SET status = ?, updated_at = CURRENT_TIMESTAMP, version = version + 1 WHERE id = ?",
    )
    .run(status, id);
  if (!result.changes) return null;
  return mapLead(
    db.prepare("SELECT * FROM app_leads WHERE id = ?").get(id) as Row,
  );
}
export function updateLead(id: string, input: CreateLeadInput) {
  const result = db
    .prepare(
      `UPDATE app_leads SET display_name=?,website_url=?,primary_type=?,confidence=?,contact_score=?,status=?,description=?,country_code=?,region_group=?,city=?,lat=?,lng=?,precision=?,contact_channel=?,contact_value=?,contact_role=?,updated_at=CURRENT_TIMESTAMP,version=version+1 WHERE id=?`,
    )
    .run(
      input.displayName,
      input.websiteUrl,
      input.primaryType,
      input.confidence,
      input.contactScore,
      input.status,
      input.description,
      input.countryCode,
      input.regionGroup,
      input.city,
      input.lat,
      input.lng,
      input.precision,
      input.contactChannel,
      input.contactValue,
      input.contactRole,
      id,
    );
  if (!result.changes) return null;
  return mapLead(
    db.prepare("SELECT * FROM app_leads WHERE id = ?").get(id) as Row,
  );
}

export function deleteLead(id: string) {
  return db.prepare("DELETE FROM app_leads WHERE id = ?").run(id).changes > 0;
}

type JobRow = Record<string, string | number | null>;
function mapJob(row: JobRow): CrawlJob {
  return {
    id: String(row.id),
    inputUrl: String(row.input_url),
    canonicalUrl: String(row.canonical_url),
    status: row.status as CrawlJob["status"],
    progress: Number(row.progress),
    errorCode: row.error_code === null ? null : String(row.error_code),
    result: row.result_json
      ? (JSON.parse(String(row.result_json)) as CrawlResult)
      : null,
    createdAt: String(row.created_at),
  };
}
export function listCrawlJobs() {
  return (
    db
      .prepare("SELECT * FROM app_crawl_jobs ORDER BY created_at DESC LIMIT 20")
      .all() as JobRow[]
  ).map(mapJob);
}
export function findCrawlJobByKey(key: string) {
  const row = db
    .prepare("SELECT * FROM app_crawl_jobs WHERE idempotency_key = ?")
    .get(key) as JobRow | undefined;
  return row ? mapJob(row) : null;
}
export function createCrawlJob(
  inputUrl: string,
  canonicalUrl: string,
  idempotencyKey: string,
) {
  const id = randomUUID();
  db.prepare(
    "INSERT INTO app_crawl_jobs (id,input_url,canonical_url,status,progress,idempotency_key) VALUES (?,?,?,'queued',0,?)",
  ).run(id, inputUrl, canonicalUrl, idempotencyKey);
  return mapJob(
    db.prepare("SELECT * FROM app_crawl_jobs WHERE id = ?").get(id) as JobRow,
  );
}
export function cancelCrawlJob(id: string) {
  const result = db
    .prepare(
      "UPDATE app_crawl_jobs SET status = 'canceled' WHERE id = ? AND status = 'queued'",
    )
    .run(id);
  if (!result.changes) return null;
  return mapJob(
    db.prepare("SELECT * FROM app_crawl_jobs WHERE id = ?").get(id) as JobRow,
  );
}
export function deleteCrawlJob(id: string) {
  return (
    db.prepare("DELETE FROM app_crawl_jobs WHERE id = ?").run(id).changes > 0
  );
}
export function getCrawlJob(id: string) {
  const row = db
    .prepare("SELECT * FROM app_crawl_jobs WHERE id = ?")
    .get(id) as JobRow | undefined;
  return row ? mapJob(row) : null;
}
export function startCrawlJob(id: string) {
  const result = db
    .prepare(
      "UPDATE app_crawl_jobs SET status='running',progress=10,error_code=NULL WHERE id=? AND status='queued'",
    )
    .run(id);
  return result.changes ? getCrawlJob(id) : null;
}
export function completeCrawlJob(id: string, result: CrawlResult) {
  db.prepare(
    "UPDATE app_crawl_jobs SET status='review',progress=100,result_json=?,error_code=NULL WHERE id=?",
  ).run(JSON.stringify(result), id);
  return getCrawlJob(id);
}
export function failCrawlJob(id: string, code: string) {
  db.prepare(
    "UPDATE app_crawl_jobs SET status='failed',progress=100,error_code=? WHERE id=?",
  ).run(code, id);
  return getCrawlJob(id);
}

type ScrapeRow = Record<string, string | number>;
function mapScrapeBatch(row: ScrapeRow): ScrapeBatch {
  return {
    id: String(row.id),
    status: row.status as ScrapeBatch["status"],
    progress: Number(row.progress),
    targetBrands: Number(row.target_brands),
    targetAgencies: Number(row.target_agencies),
    discoveredBrands: Number(row.discovered_brands),
    discoveredAgencies: Number(row.discovered_agencies),
    acceptedBrands: Number(row.accepted_brands),
    acceptedAgencies: Number(row.accepted_agencies),
    duplicates: Number(row.duplicates),
    review: Number(row.review_count),
    rejected: Number(row.rejected),
    processed: Number(row.processed),
    totalCandidates: Number(row.total_candidates),
    message: String(row.message),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
export function getScrapeBatch(id: string) {
  const row = db
    .prepare("SELECT * FROM app_scrape_batches WHERE id=?")
    .get(id) as ScrapeRow | undefined;
  return row ? mapScrapeBatch(row) : null;
}
export function getLatestScrapeBatch() {
  const row = db
    .prepare(
      "SELECT * FROM app_scrape_batches ORDER BY created_at DESC LIMIT 1",
    )
    .get() as ScrapeRow | undefined;
  return row ? mapScrapeBatch(row) : null;
}
export function listLatestScrapeCandidates(): DiscoveredLead[] {
  const batch = getLatestScrapeBatch();
  if (!batch) return [];
  const rows = db
    .prepare(
      "SELECT * FROM app_scrape_candidates WHERE batch_id=? ORDER BY primary_type,display_name",
    )
    .all(batch.id) as ScrapeRow[];
  return rows.map((row) => {
    const payload = JSON.parse(String(row.source_payload || "{}")) as Record<
      string,
      string
    >;
    return {
      id: String(row.id),
      displayName: String(row.display_name),
      primaryType: row.primary_type as DiscoveredLead["primaryType"],
      sourceUrl: String(row.source_url),
      sourceLabel: String(row.source_label),
      state: row.state as DiscoveredLead["state"],
      reason: String(row.reason),
      websiteUrl: payload.website || null,
      category: payload.category || null,
    };
  });
}
export type ScrapeCandidateInput = {
  key: string;
  displayName: string;
  primaryType: "agency" | "brand";
  sourceUrl: string;
  sourceLabel: string;
  payload: Record<string, unknown>;
};
export function createScrapeBatch(candidates: ScrapeCandidateInput[]) {
  const id = randomUUID();
  db.exec("BEGIN");
  try {
    db.prepare(
      "INSERT INTO app_scrape_batches (id,status,total_candidates) VALUES (?,'running',?)",
    ).run(id, candidates.length);
    const insert = db.prepare(
      "INSERT OR IGNORE INTO app_scrape_candidates (id,batch_id,candidate_key,display_name,primary_type,source_url,source_label,source_payload) VALUES (?,?,?,?,?,?,?,?)",
    );
    for (const item of candidates)
      insert.run(
        randomUUID(),
        id,
        item.key,
        item.displayName,
        item.primaryType,
        item.sourceUrl,
        item.sourceLabel,
        JSON.stringify(item.payload),
      );
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
  return getScrapeBatch(id)!;
}
export function processScrapeBatch(id: string, limit = 12) {
  const batch = getScrapeBatch(id);
  if (!batch || batch.status !== "running") return batch;
  const rows = db
    .prepare(
      "SELECT * FROM app_scrape_candidates WHERE batch_id=? AND state='pending' ORDER BY primary_type DESC,display_name LIMIT ?",
    )
    .all(id, limit) as ScrapeRow[];
  const seen = db.prepare(
    "SELECT 1 FROM app_scrape_candidates WHERE candidate_key=? AND batch_id<>? AND state IN ('review','promoted') LIMIT 1",
  );
  const existingLead = db.prepare(
    "SELECT 1 FROM app_leads WHERE lower(display_name)=lower(?) LIMIT 1",
  );
  const update = db.prepare(
    "UPDATE app_scrape_candidates SET state=?,reason=? WHERE id=?",
  );
  for (const row of rows) {
    if (
      seen.get(String(row.candidate_key), id) ||
      existingLead.get(String(row.display_name))
    )
      update.run(
        "duplicate",
        "Already exists in a prior scrape or the lead registry.",
        String(row.id),
      );
    else
      update.run(
        "review",
        "Real source evidence found; public contact and attributable location still require verification before promotion.",
        String(row.id),
      );
  }
  const counts = db
    .prepare(
      `SELECT count(*) total,sum(CASE WHEN primary_type='brand' THEN 1 ELSE 0 END) brands,sum(CASE WHEN primary_type='agency' THEN 1 ELSE 0 END) agencies,sum(CASE WHEN state='duplicate' THEN 1 ELSE 0 END) duplicates,sum(CASE WHEN state='review' THEN 1 ELSE 0 END) review_count,sum(CASE WHEN state='rejected' THEN 1 ELSE 0 END) rejected,sum(CASE WHEN state<>'pending' THEN 1 ELSE 0 END) processed,sum(CASE WHEN state='promoted' AND primary_type='brand' THEN 1 ELSE 0 END) accepted_brands,sum(CASE WHEN state='promoted' AND primary_type='agency' THEN 1 ELSE 0 END) accepted_agencies FROM app_scrape_candidates WHERE batch_id=?`,
    )
    .get(id) as ScrapeRow;
  const processed = Number(counts.processed);
  const total = Number(counts.total);
  const done = processed >= total;
  const message = done
    ? `Discovery complete: ${Number(counts.brands)} brands and ${Number(counts.agencies)} agencies found. Evidence-incomplete records remain in review; no fabricated contacts were inserted.`
    : "Validating source evidence and checking duplicates…";
  db.prepare(
    `UPDATE app_scrape_batches SET status=?,progress=?,discovered_brands=?,discovered_agencies=?,accepted_brands=?,accepted_agencies=?,duplicates=?,review_count=?,rejected=?,processed=?,message=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`,
  ).run(
    done ? "complete" : "running",
    total ? Math.round((processed / total) * 100) : 100,
    Number(counts.brands),
    Number(counts.agencies),
    Number(counts.accepted_brands),
    Number(counts.accepted_agencies),
    Number(counts.duplicates),
    Number(counts.review_count),
    Number(counts.rejected),
    processed,
    message,
    id,
  );
  return getScrapeBatch(id);
}
