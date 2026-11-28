PRAGMA foreign_keys = ON;

CREATE TABLE workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 120),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (id)
);

CREATE TABLE workspace_members (
  workspace_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('viewer','editor','admin','owner')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (workspace_id, user_id),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

CREATE TABLE leads (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 240),
  canonical_domain TEXT,
  website_url TEXT,
  primary_social_url TEXT,
  primary_type TEXT NOT NULL DEFAULT 'unknown' CHECK (primary_type IN ('agency','brand','unknown')),
  agency_score INTEGER NOT NULL DEFAULT 0 CHECK (agency_score BETWEEN 0 AND 100),
  brand_score INTEGER NOT NULL DEFAULT 0 CHECK (brand_score BETWEEN 0 AND 100),
  classification_version TEXT NOT NULL,
  partner_status TEXT NOT NULL DEFAULT 'unverified' CHECK (partner_status IN ('confirmed','claimed','unverified')),
  shop_presence_status TEXT NOT NULL DEFAULT 'unverified' CHECK (shop_presence_status IN ('confirmed','claimed','unverified')),
  description TEXT,
  status TEXT NOT NULL DEFAULT 'not_contacted' CHECK (status IN ('contacted','not_contacted')),
  contact_score INTEGER NOT NULL DEFAULT 0 CHECK (contact_score BETWEEN 0 AND 100),
  review_state TEXT NOT NULL DEFAULT 'pending' CHECK (review_state IN ('pending','accepted','rejected','needs_review')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_verified_at TEXT,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version > 0),
  archived_at TEXT,
  UNIQUE (workspace_id, id),
  CHECK (canonical_domain IS NULL OR canonical_domain = lower(canonical_domain)),
  CHECK (website_url IS NOT NULL OR primary_social_url IS NOT NULL),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX leads_workspace_domain_active_uniq
  ON leads (workspace_id, canonical_domain)
  WHERE canonical_domain IS NOT NULL AND archived_at IS NULL;

CREATE TRIGGER leads_updated_at
AFTER UPDATE ON leads
FOR EACH ROW WHEN NEW.version = OLD.version
BEGIN
  UPDATE leads SET updated_at = CURRENT_TIMESTAMP, version = OLD.version + 1 WHERE id = OLD.id;
END;

CREATE TABLE lead_sources (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  url TEXT NOT NULL,
  canonical_url TEXT NOT NULL,
  source_type TEXT NOT NULL,
  fetch_status TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  content_hash TEXT,
  excerpt TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, lead_id, canonical_url),
  FOREIGN KEY (workspace_id, lead_id) REFERENCES leads(workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE lead_locations (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  country_code TEXT CHECK (country_code IS NULL OR (length(country_code) = 2 AND country_code = upper(country_code))),
  region_group TEXT CHECK (region_group IS NULL OR region_group IN ('EU','UK','US','SEA','Other','Unknown')),
  admin1 TEXT,
  admin2 TEXT,
  city TEXT,
  postal_code TEXT,
  public_business_address TEXT,
  lat REAL CHECK (lat BETWEEN -90 AND 90),
  lng REAL CHECK (lng BETWEEN -180 AND 180),
  precision TEXT NOT NULL DEFAULT 'unknown' CHECK (precision IN ('rooftop','street','postcode','city','admin1','country','unknown')),
  geocoder TEXT,
  source_id TEXT,
  is_primary INTEGER NOT NULL DEFAULT 0 CHECK (is_primary IN (0,1)),
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workspace_id, id),
  CHECK ((lat IS NULL AND lng IS NULL) OR (lat IS NOT NULL AND lng IS NOT NULL)),
  FOREIGN KEY (workspace_id, lead_id) REFERENCES leads(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, source_id) REFERENCES lead_sources(workspace_id, id) ON DELETE RESTRICT
);
CREATE UNIQUE INDEX lead_locations_one_primary_idx ON lead_locations(workspace_id, lead_id) WHERE is_primary = 1;

CREATE TABLE lead_contacts (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','phone','whatsapp','viber','telegram','instagram','messenger','other')),
  normalized_value TEXT NOT NULL,
  display_value TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'unknown' CHECK (role IN ('owner','founder','business_development','partnerships','sales','marketing','support','general','unknown')),
  role_confidence INTEGER CHECK (role_confidence BETWEEN 0 AND 100),
  verification_state TEXT NOT NULL DEFAULT 'published' CHECK (verification_state IN ('published','format_valid','domain_dns_valid','link_reachable','manually_confirmed','stale','invalid','opt_out')),
  source_id TEXT NOT NULL,
  observed_at TEXT NOT NULL,
  last_checked_at TEXT,
  opt_out_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, lead_id, channel, normalized_value),
  FOREIGN KEY (workspace_id, lead_id) REFERENCES leads(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, source_id) REFERENCES lead_sources(workspace_id, id) ON DELETE RESTRICT
);

CREATE TABLE keyword_rules (
  id TEXT PRIMARY KEY,
  workspace_id TEXT,
  phrase TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'en',
  category TEXT NOT NULL,
  weight INTEGER NOT NULL CHECK (weight BETWEEN -100 AND 100),
  negative_flag INTEGER NOT NULL DEFAULT 0 CHECK (negative_flag IN (0,1)),
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0,1)),
  rule_version TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX keyword_rules_unique ON keyword_rules(COALESCE(workspace_id,''), phrase, locale, category, rule_version);

CREATE TABLE lead_evidence (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  source_id TEXT NOT NULL,
  rule_id TEXT,
  matched_text TEXT NOT NULL,
  context TEXT,
  weight INTEGER NOT NULL CHECK (weight BETWEEN -100 AND 100),
  observed_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (workspace_id, lead_id) REFERENCES leads(workspace_id, id) ON DELETE CASCADE,
  FOREIGN KEY (workspace_id, source_id) REFERENCES lead_sources(workspace_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (rule_id) REFERENCES keyword_rules(id) ON DELETE RESTRICT
);

CREATE TABLE crawl_jobs (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  input_url TEXT NOT NULL,
  job_status TEXT NOT NULL DEFAULT 'queued' CHECK (job_status IN ('queued','running','extracting','validating','geocoding','review','accepted','rejected','failed','canceled')),
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 20),
  next_run_at TEXT,
  error_code TEXT,
  progress INTEGER NOT NULL DEFAULT 0 CHECK (progress BETWEEN 0 AND 100),
  created_by TEXT NOT NULL,
  idempotency_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workspace_id, id),
  UNIQUE (workspace_id, idempotency_key),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

CREATE TABLE crawl_pages (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  url TEXT NOT NULL,
  status TEXT NOT NULL,
  hash TEXT,
  observed_at TEXT NOT NULL,
  UNIQUE (workspace_id, job_id, url),
  FOREIGN KEY (workspace_id, job_id) REFERENCES crawl_jobs(workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE candidates (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  payload TEXT NOT NULL CHECK (json_valid(payload)),
  gate_result INTEGER CHECK (gate_result IN (0,1)),
  rejection_reason TEXT,
  review_state TEXT NOT NULL DEFAULT 'pending' CHECK (review_state IN ('pending','accepted','rejected','needs_review')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workspace_id, id),
  CHECK (gate_result IS NOT 0 OR rejection_reason IS NOT NULL),
  FOREIGN KEY (workspace_id, job_id) REFERENCES crawl_jobs(workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE contact_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  lead_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  old_status TEXT NOT NULL CHECK (old_status IN ('contacted','not_contacted')),
  new_status TEXT NOT NULL CHECK (new_status IN ('contacted','not_contacted')),
  notes TEXT,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK (old_status <> new_status),
  FOREIGN KEY (workspace_id, lead_id) REFERENCES leads(workspace_id, id) ON DELETE CASCADE
);

CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  actor_id TEXT,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('user','worker','mcp','system')),
  action TEXT NOT NULL,
  entity_id TEXT,
  before_redacted TEXT CHECK (before_redacted IS NULL OR json_valid(before_redacted)),
  after_redacted TEXT CHECK (after_redacted IS NULL OR json_valid(after_redacted)),
  request_id TEXT NOT NULL,
  occurred_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE RESTRICT
);

CREATE TRIGGER audit_events_no_update BEFORE UPDATE ON audit_events BEGIN SELECT RAISE(ABORT, 'audit_events are append-only'); END;
CREATE TRIGGER audit_events_no_delete BEFORE DELETE ON audit_events BEGIN SELECT RAISE(ABORT, 'audit_events are append-only'); END;

CREATE TABLE workspace_preferences (
  workspace_id TEXT PRIMARY KEY,
  retention_days INTEGER NOT NULL DEFAULT 365 CHECK (retention_days BETWEEN 30 AND 3650),
  daily_crawl_limit INTEGER NOT NULL DEFAULT 100 CHECK (daily_crawl_limit BETWEEN 0 AND 100000),
  settings TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(settings)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

CREATE TABLE suppression_list (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','phone','whatsapp','viber','telegram','instagram','messenger','other')),
  normalized_value TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (workspace_id, channel, normalized_value),
  FOREIGN KEY (workspace_id) REFERENCES workspaces(id) ON DELETE CASCADE
);

INSERT INTO keyword_rules (id, phrase, locale, category, weight, negative_flag, rule_version) VALUES
  ('r01','TikTok Shop','en','qualifying',0,0,'1.0.0'),
  ('r02','TikTok Shop Partner','en','agency',35,0,'1.0.0'),
  ('r03','TikTok Shop agency','en','agency',35,0,'1.0.0'),
  ('r04','affiliate management','en','agency',15,0,'1.0.0'),
  ('r05','creator seeding','en','agency',15,0,'1.0.0'),
  ('r06','GMV Max','en','qualifying',0,0,'1.0.0'),
  ('r07','livestream commerce','en','qualifying',0,0,'1.0.0'),
  ('r08','TikTok Shop Agentur','de','qualifying',0,0,'1.0.0'),
  ('r09','agence TikTok Shop','fr','qualifying',0,0,'1.0.0'),
  ('r10','agencia TikTok Shop','es','qualifying',0,0,'1.0.0'),
  ('r11','toko TikTok Shop','id','qualifying',0,0,'1.0.0'),
  ('r12','kedai TikTok Shop','ms','qualifying',0,0,'1.0.0'),
  ('r13','careers','en','excluded_context',0,1,'1.0.0'),
  ('r14','vacancy','en','excluded_context',0,1,'1.0.0'),
  ('r15','apply now','en','excluded_context',0,1,'1.0.0'),
  ('r16','job description','en','excluded_context',0,1,'1.0.0'),
  ('r17','hiring post','en','excluded_context',0,1,'1.0.0'),
  ('r18','directory listing','en','excluded_context',0,1,'1.0.0'),
  ('r19','news article','en','excluded_context',0,1,'1.0.0'),
  ('r20','personal profile','en','excluded_context',0,1,'1.0.0');

