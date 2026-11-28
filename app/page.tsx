"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  BarChart3,
  Building2,
  ChevronDown,
  Download,
  Filter,
  Globe2,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  Radar,
  RotateCcw,
  Search,
  Sun,
  Target,
  Trash2,
  Users,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  GlobeViewport,
  type GlobeViewportHandle,
} from "@/components/globe/globe-viewport";
import type { CrawlJob, CreateLeadInput, DiscoveredLead, Lead, ScrapeBatch } from "@/lib/leads";

function Theme() {
  const [light, setLight] = useState(() =>
    typeof window !== "undefined"
      ? localStorage.getItem("vistrium-theme") === "light"
      : false,
  );
  useEffect(() => {
    document.documentElement.dataset.theme = light ? "light" : "dark";
  }, [light]);
  function toggle() {
    const next = !light;
    document.documentElement.dataset.theme = next ? "light" : "dark";
    localStorage.setItem("vistrium-theme", next ? "light" : "dark");
    setLight(next);
  }
  return (
    <button
      className="iconButton"
      onClick={toggle}
      aria-label="Toggle theme"
      suppressHydrationWarning
    >
      {light ? <Moon /> : <Sun />}
    </button>
  );
}
function Kpi({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value: string | number;
  tone?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="kpi">
      <span style={{ color: tone }}>{children}</span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </article>
  );
}
const blank: CreateLeadInput = {
  displayName: "",
  websiteUrl: "https://",
  primaryType: "agency",
  confidence: 75,
  contactScore: 60,
  status: "not_contacted",
  description: "",
  countryCode: "",
  regionGroup: "Other",
  city: "",
  lat: 0,
  lng: 0,
  precision: "city",
  contactChannel: "email",
  contactValue: "",
  contactRole: "general",
};
function initialParam(name: string, fallback: string) {
  void name;
  return fallback;
}

const agencyMapLocations: Record<string, [string, string, number, number]> = {
  "Pattern":["Melbourne","AU",-37.8136,144.9631],"ToWebOrNotToWeb":["Paris","FR",48.8566,2.3522],"IF. Agency":["Manchester","GB",53.4808,-2.2426],"Krolog Inc.":["Toronto","CA",43.6532,-79.3832],"Pro Marketer":["Toronto","CA",43.6532,-79.3832],"Change Marketing":["Manchester","GB",53.4808,-2.2426],"Toucan Ecommerce":["London","GB",51.5072,-0.1276],"Amazon Consultant":["Manchester","GB",53.4808,-2.2426],"VML":["London","GB",51.5072,-0.1276],"Cake Agency":["Birmingham","GB",52.4862,-1.8904],"Cake":["Birmingham","GB",52.4862,-1.8904],"Adnomics":["London","GB",51.5072,-0.1276],"Hunter Digital":["New York","US",40.7128,-74.006],"Davies Meyer":["Hamburg","DE",53.5511,9.9937],"Leeside Digital":["London","GB",51.5072,-0.1276],"TipTop Global Ventures":["Miami","US",25.7617,-80.1918],"Media Elephant":["Los Angeles","US",34.0522,-118.2437],"SPCTEK":["Dallas","US",32.7767,-96.797],"Boosteo":["Madrid","ES",40.4168,-3.7038],"MyTeamz":["Manchester","GB",53.4808,-2.2426],"Juggernaut Commerce":["Sydney","AU",-33.8688,151.2093],"Ecom Development NYC":["New York","US",40.7128,-74.006],"SEO 2 DEV":["Manchester","GB",53.4808,-2.2426],"Success Ecom":["Los Angeles","US",34.0522,-118.2437],"The Rocket Retail":["Los Angeles","US",34.0522,-118.2437],"Conversionex":["Albuquerque","US",35.0844,-106.6504],"Go Massive":["Austin","US",30.2672,-97.7431],"Automated Investments Group":["Miami","US",25.7617,-80.1918],"Innovative Hub Singapore":["Singapore","SG",1.3521,103.8198],"Suntech Digital":["Singapore","SG",1.3521,103.8198]
};

function ScrapeControl({
  batch,
  onBatch,
}: {
  batch: ScrapeBatch | null;
  onBatch: (batch: ScrapeBatch) => void;
}) {
  const [starting, setStarting] = useState(false);
  const active = batch?.status === "running";
  async function start() {
    setStarting(true);
    const response = await fetch("/api/scrape", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    const body = await response.json();
    setStarting(false);
    if (response.ok) onBatch(body.item);
  }
  useEffect(() => {
    if (!active || !batch) return;
    const timer = setTimeout(async () => {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: batch.id }),
      });
      const body = await response.json();
      if (response.ok) onBatch(body.item);
    }, 260);
    return () => clearTimeout(timer);
  }, [active, batch, onBatch]);
  if (active && batch)
    return (
      <div className="scrapeProgress" role="status" aria-live="polite">
        <div>
          <span>Scraping real sources</span>
          <b>{batch.progress}%</b>
        </div>
        <progress max="100" value={batch.progress} />
        <small>
          {batch.processed}/{batch.totalCandidates} checked ·{" "}
          {batch.discoveredBrands} brands · {batch.discoveredAgencies} agencies
        </small>
      </div>
    );
  return (
    <button className="scrapeButton" onClick={start} disabled={starting}>
      <Radar />
      {starting ? "Starting…" : "Scrape leads"}
    </button>
  );
}

function AddLead({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (lead: Lead) => void;
}) {
  const [value, setValue] = useState(blank);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  function field<K extends keyof CreateLeadInput>(
    key: K,
    next: CreateLeadInput[K],
  ) {
    setValue((current) => ({ ...current, [key]: next }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(value),
    });
    const body = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(body.error || "Could not save lead.");
      return;
    }
    onCreated(body.item);
  }
  return (
    <div className="modalBackdrop" role="presentation">
      <form className="leadModal" onSubmit={submit} aria-labelledby="add-title">
        <header>
          <div>
            <small>SQLITE RECORD</small>
            <h2 id="add-title">Add verified lead</h2>
          </div>
          <button
            type="button"
            className="iconButton"
            onClick={onClose}
            aria-label="Close add lead"
          >
            <X />
          </button>
        </header>
        <p>
          Required fields create a persistent development record and a real
          globe pin.
        </p>
        <div className="formGrid">
          <label>
            Business name
            <input
              required
              value={value.displayName}
              onChange={(e) => field("displayName", e.target.value)}
            />
          </label>
          <label>
            Website URL
            <input
              required
              type="url"
              value={value.websiteUrl}
              onChange={(e) => field("websiteUrl", e.target.value)}
            />
          </label>
          <label>
            Type
            <select
              value={value.primaryType}
              onChange={(e) =>
                field(
                  "primaryType",
                  e.target.value as CreateLeadInput["primaryType"],
                )
              }
            >
              <option value="agency">Agency</option>
              <option value="brand">Brand</option>
            </select>
          </label>
          <label>
            City
            <input
              required
              value={value.city}
              onChange={(e) => field("city", e.target.value)}
            />
          </label>
          <label>
            Country code
            <input
              required
              maxLength={2}
              placeholder="GB"
              value={value.countryCode}
              onChange={(e) =>
                field("countryCode", e.target.value.toUpperCase())
              }
            />
          </label>
          <label>
            Region
            <select
              value={value.regionGroup}
              onChange={(e) => field("regionGroup", e.target.value)}
            >
              {["EU", "UK", "US", "SEA", "Other"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Latitude
            <input
              required
              type="number"
              step="any"
              min="-90"
              max="90"
              value={value.lat}
              onChange={(e) => field("lat", Number(e.target.value))}
            />
          </label>
          <label>
            Longitude
            <input
              required
              type="number"
              step="any"
              min="-180"
              max="180"
              value={value.lng}
              onChange={(e) => field("lng", Number(e.target.value))}
            />
          </label>
          <label>
            Confidence
            <input
              type="number"
              min="0"
              max="100"
              value={value.confidence}
              onChange={(e) => field("confidence", Number(e.target.value))}
            />
          </label>
          <label>
            Contact score
            <input
              type="number"
              min="0"
              max="100"
              value={value.contactScore}
              onChange={(e) => field("contactScore", Number(e.target.value))}
            />
          </label>
          <label>
            Contact channel
            <select
              value={value.contactChannel}
              onChange={(e) => field("contactChannel", e.target.value)}
            >
              {[
                "email",
                "phone",
                "instagram",
                "whatsapp",
                "telegram",
                "messenger",
                "other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Public contact
            <input
              required
              value={value.contactValue}
              onChange={(e) => field("contactValue", e.target.value)}
            />
          </label>
          <label className="wide">
            Description
            <textarea
              value={value.description}
              onChange={(e) => field("description", e.target.value)}
            />
          </label>
        </div>
        {error && (
          <div className="formError" role="alert">
            {error}
          </div>
        )}
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primaryAction" disabled={saving}>
            {saving ? "Saving…" : "Save lead"}
          </button>
        </footer>
      </form>
    </div>
  );
}

function EditLead({
  lead,
  onClose,
  onSaved,
}: {
  lead: Lead;
  onClose: () => void;
  onSaved: (lead: Lead) => void;
}) {
  const [value, setValue] = useState({ ...lead });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  function field(key: keyof Lead, next: string | number) {
    setValue((current) => ({ ...current, [key]: next }));
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const response = await fetch("/api/leads", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: lead.id, lead: value }),
    });
    const body = await response.json();
    setSaving(false);
    if (!response.ok) {
      setError(body.error || "Could not update lead.");
      return;
    }
    onSaved(body.item);
  }
  return (
    <div className="modalBackdrop">
      <form
        className="leadModal"
        onSubmit={submit}
        aria-labelledby="edit-title"
      >
        <header>
          <div>
            <small>EDIT SQLITE RECORD</small>
            <h2 id="edit-title">Edit lead</h2>
          </div>
          <button
            type="button"
            className="iconButton"
            onClick={onClose}
            aria-label="Close edit lead"
          >
            <X />
          </button>
        </header>
        <div className="formGrid">
          <label>
            Business name
            <input
              required
              value={value.displayName}
              onChange={(e) => field("displayName", e.target.value)}
            />
          </label>
          <label>
            Website URL
            <input
              required
              type="url"
              value={value.websiteUrl}
              onChange={(e) => field("websiteUrl", e.target.value)}
            />
          </label>
          <label>
            Type
            <select
              value={value.primaryType}
              onChange={(e) => field("primaryType", e.target.value)}
            >
              <option value="agency">Agency</option>
              <option value="brand">Brand</option>
            </select>
          </label>
          <label>
            City
            <input
              required
              value={value.city}
              onChange={(e) => field("city", e.target.value)}
            />
          </label>
          <label>
            Country code
            <input
              required
              maxLength={2}
              value={value.countryCode}
              onChange={(e) =>
                field("countryCode", e.target.value.toUpperCase())
              }
            />
          </label>
          <label>
            Region
            <select
              value={value.regionGroup}
              onChange={(e) => field("regionGroup", e.target.value)}
            >
              {["EU", "UK", "US", "SEA", "Other"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Latitude
            <input
              type="number"
              step="any"
              value={value.lat}
              onChange={(e) => field("lat", Number(e.target.value))}
            />
          </label>
          <label>
            Longitude
            <input
              type="number"
              step="any"
              value={value.lng}
              onChange={(e) => field("lng", Number(e.target.value))}
            />
          </label>
          <label>
            Confidence
            <input
              type="number"
              min="0"
              max="100"
              value={value.confidence}
              onChange={(e) => field("confidence", Number(e.target.value))}
            />
          </label>
          <label>
            Contact score
            <input
              type="number"
              min="0"
              max="100"
              value={value.contactScore}
              onChange={(e) => field("contactScore", Number(e.target.value))}
            />
          </label>
          <label>
            Contact channel
            <select
              value={value.contactChannel}
              onChange={(e) => field("contactChannel", e.target.value)}
            >
              {[
                "email",
                "phone",
                "instagram",
                "whatsapp",
                "telegram",
                "messenger",
                "other",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Public contact
            <input
              required
              value={value.contactValue}
              onChange={(e) => field("contactValue", e.target.value)}
            />
          </label>
          <label className="wide">
            Description
            <textarea
              value={value.description}
              onChange={(e) => field("description", e.target.value)}
            />
          </label>
        </div>
        {error && (
          <div className="formError" role="alert">
            {error}
          </div>
        )}
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button className="primaryAction" disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </footer>
      </form>
    </div>
  );
}

function ScraperPanel({
  jobs,
  onChange,
}: {
  jobs: CrawlJob[];
  onChange: () => Promise<void>;
}) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [running, setRunning] = useState<string | null>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    const response = await fetch("/api/jobs", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url }),
    });
    const body = await response.json();
    setSubmitting(false);
    if (!response.ok) {
      setError(`${body.error}${body.code ? ` (${body.code})` : ""}`);
      return;
    }
    setUrl("");
    await onChange();
  }
  async function action(id: string, next: "cancel" | "run") {
    if (next === "run") setRunning(id);
    setError("");
    const response = await fetch("/api/jobs", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action: next }),
    });
    if (!response.ok) {
      const body = await response.json();
      setError(`Worker stopped: ${body.item?.errorCode || body.error}`);
    }
    setRunning(null);
    await onChange();
  }
  async function remove(id: string) {
    await fetch(`/api/jobs?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await onChange();
  }
  return (
    <section className="scraperPanel">
      <div className="title">
        <small>URL INTAKE</small>
        <b>{jobs.filter((x) => x.status === "queued").length} queued</b>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="crawl-url">Public business URL</label>
        <div>
          <input
            id="crawl-url"
            type="url"
            required
            placeholder="https://company.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
          <button disabled={submitting}>
            {submitting ? "Checking…" : "Queue"}
          </button>
        </div>
      </form>
      {error && (
        <p className="jobError" role="alert">
          {error}
        </p>
      )}
      <div className="jobList">
        {jobs.slice(0, 4).map((job) => {
          const host = new URL(job.canonicalUrl).hostname;
          return (
            <article key={job.id} className="jobCard">
              <div className="jobSummary">
                <b>{job.result?.title || host}</b>
                <small>
                  {job.status} · {job.progress}%
                </small>
                {job.result && (
                  <p>
                    {job.result.keywordHits.length} TikTok signals ·{" "}
                    {job.result.contactHints.length} contacts
                  </p>
                )}
                {job.errorCode && <p>{job.errorCode}</p>}
              </div>
              <div className="jobActions">
                {job.status === "queued" && (
                  <>
                    <button
                      className="runJob"
                      disabled={running === job.id}
                      onClick={() => action(job.id, "run")}
                      aria-label={`Run job for ${host}`}
                    >
                      {running === job.id ? "…" : "Run"}
                    </button>
                    <button
                      onClick={() => action(job.id, "cancel")}
                      aria-label={`Cancel job for ${host}`}
                    >
                      <X />
                    </button>
                  </>
                )}
                {job.status !== "queued" && job.status !== "running" && (
                  <button
                    onClick={() => remove(job.id)}
                    aria-label={`Remove job for ${host}`}
                  >
                    <Trash2 />
                  </button>
                )}
              </div>
            </article>
          );
        })}
        {!jobs.length && <p>No URL jobs yet.</p>}
      </div>
      <p className="workerNote">
        Run performs a pinned-IP, size-limited HTML fetch. Results remain in
        review and never auto-create a lead.
      </p>
    </section>
  );
}

function LeadTable({
  leads,
  onSelect,
  onStatus,
  onDelete,
}: {
  leads: Lead[];
  onSelect: (lead: Lead) => void;
  onStatus: (lead: Lead, status: Lead["status"]) => void;
  onDelete: (lead: Lead) => void;
}) {
  return (
    <div className="leadTableWrap">
      <table className="leadTable">
        <thead>
          <tr>
            <th>Name</th>
            <th>Type</th>
            <th>Confidence</th>
            <th>Location</th>
            <th>Contact</th>
            <th>Status</th>
            <th>
              <span className="srOnly">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {leads.map((lead) => (
            <tr key={lead.id} onClick={() => onSelect(lead)}>
              <td>
                <a
                  href={lead.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                >
                  {lead.displayName}
                </a>
                <small>{lead.description}</small>
              </td>
              <td>
                <span className={`typeBadge ${lead.primaryType}`}>
                  {lead.primaryType}
                </span>
              </td>
              <td>
                <b>{lead.confidence}</b>
                <small>Contact {lead.contactScore}</small>
              </td>
              <td>
                {lead.city}
                <small>
                  {lead.countryCode} · {lead.precision}
                </small>
              </td>
              <td>
                {lead.contactValue}
                <small>{lead.contactRole}</small>
              </td>
              <td>
                <select
                  aria-label={`Status for ${lead.displayName}`}
                  value={lead.status}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    onStatus(lead, e.target.value as Lead["status"])
                  }
                >
                  <option value="not_contacted">Not contacted</option>
                  <option value="contacted">Contacted</option>
                </select>
              </td>
              <td>
                <button
                  className="deleteButton"
                  aria-label={`Delete ${lead.displayName}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(lead);
                  }}
                >
                  <Trash2 />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!leads.length && (
        <div className="emptyResults">
          <Search />
          <h2>No leads match</h2>
          <p>Reset filters or add a verified lead.</p>
        </div>
      )}
    </div>
  );
}

function DiscoveryTable({ items }: { items: DiscoveredLead[] }) {
  return <div className="leadTableWrap"><table className="leadTable discoveryTable"><thead><tr><th>Discovered lead</th><th>Type</th><th>Category</th><th>Evidence source</th><th>State</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><a href={item.websiteUrl || item.sourceUrl} target="_blank" rel="noreferrer">{item.displayName}</a><small>{item.websiteUrl || "TikTok Shop seller record"}</small></td><td><span className={`typeBadge ${item.primaryType}`}>{item.primaryType}</span></td><td>{item.category || "Ecommerce services"}</td><td><a href={item.sourceUrl} target="_blank" rel="noreferrer">Open evidence</a><small>{item.sourceLabel}</small></td><td><span className={`candidateState ${item.state}`}>{item.state}</span><small>{item.reason || "Awaiting processing"}</small></td></tr>)}</tbody></table></div>;
}

export default function Home() {
  const initialView =
    initialParam("view", "globe") === "table" ? "table" : "globe";
  const [initialSelectedId, setInitialSelectedId] = useState("");
  const [view, setView] = useState<"globe" | "table">(initialView);
  const [rotating, setRotating] = useState(true);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [facets, setFacets] = useState<{
    regions: { value: string; count: number }[];
    countries: { value: string; count: number }[];
  }>({ regions: [], countries: [] });
  const [jobs, setJobs] = useState<CrawlJob[]>([]);
  const [scrapeBatch, setScrapeBatch] = useState<ScrapeBatch | null>(null);
  const [discoveredLeads, setDiscoveredLeads] = useState<DiscoveredLead[]>([]);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<
    "none" | "filters" | "inspector"
  >("none");
  const [search, setSearch] = useState(() => initialParam("search", ""));
  const [type, setType] = useState(() => initialParam("type", "all"));
  const [status, setStatus] = useState(() => initialParam("status", "all"));
  const [region, setRegion] = useState(() => initialParam("region", ""));
  const [country, setCountry] = useState(() => initialParam("country", ""));
  const [minimum, setMinimum] = useState(() =>
    Number(initialParam("minimum", "0")),
  );
  const [notice, setNotice] = useState("");
  const [urlHydrated, setUrlHydrated] = useState(false);
  const globeRef = useRef<GlobeViewportHandle>(null);
  const candidatesBatchIdRef = useRef("");
  useEffect(() => {
    const timer = setTimeout(() => {
      const query = new URLSearchParams(location.search);
      setView(query.get("view") === "table" ? "table" : "globe");
      setSearch(query.get("search") || "");
      setType(query.get("type") || "all");
      setStatus(query.get("status") || "all");
      setRegion(query.get("region") || "");
      setCountry(query.get("country") || "");
      setMinimum(Number(query.get("minimum") || 0));
      setInitialSelectedId(query.get("selected") || "");
      setUrlHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  const load = useCallback(async () => {
    setLoading(true);
    const query = new URLSearchParams({ minimumConfidence: String(minimum) });
    if (search) query.set("search", search);
    if (type !== "all") query.set("type", type);
    if (status !== "all") query.set("status", status);
    if (region) query.set("region", region);
    if (country) query.set("country", country);
    const response = await fetch(`/api/leads?${query}`, { cache: "no-store" });
    const body = await response.json();
    setLeads(body.items || []);
    setFacets(body.facets || { regions: [], countries: [] });
    setLoading(false);
  }, [search, type, status, region, country, minimum]);
  const loadJobs = useCallback(async () => {
    const response = await fetch("/api/jobs", { cache: "no-store" });
    const body = await response.json();
    setJobs(body.items || []);
  }, []);
  const loadScrape = useCallback(async () => {
    const response = await fetch("/api/scrape", { cache: "no-store" });
    const body = await response.json();
    setScrapeBatch(body.item || null);
    setDiscoveredLeads(body.candidates || []);
    candidatesBatchIdRef.current = body.item?.id || "";
  }, []);
  useEffect(() => {
    const timer = setTimeout(load, 180);
    return () => clearTimeout(timer);
  }, [load]);
  useEffect(() => {
    const timer = setTimeout(loadJobs, 0);
    return () => clearTimeout(timer);
  }, [loadJobs]);
  useEffect(() => {
    const timer = setTimeout(loadScrape, 0);
    return () => clearTimeout(timer);
  }, [loadScrape]);
  useEffect(() => {
    if (scrapeBatch?.status !== "complete" || scrapeBatch.id === candidatesBatchIdRef.current) return;
    const timer = setTimeout(loadScrape, 0);
    return () => clearTimeout(timer);
  }, [scrapeBatch, loadScrape]);
  const activeSelected = selected
    ? leads.some((x) => x.id === selected.id)
      ? selected
      : null
    : leads.find((x) => x.id === initialSelectedId) || null;
  useEffect(() => {
    if (loading || !urlHydrated) return;
    const query = new URLSearchParams();
    if (view !== "globe") query.set("view", view);
    if (search) query.set("search", search);
    if (type !== "all") query.set("type", type);
    if (status !== "all") query.set("status", status);
    if (region) query.set("region", region);
    if (country) query.set("country", country);
    if (minimum) query.set("minimum", String(minimum));
    if (activeSelected) query.set("selected", activeSelected.id);
    history.replaceState(
      null,
      "",
      `${location.pathname}${query.size ? `?${query}` : ""}`,
    );
  }, [
    view,
    search,
    type,
    status,
    region,
    country,
    minimum,
    activeSelected,
    loading,
    urlHydrated,
  ]);
  const metrics = useMemo(
    () => ({
      total: leads.length,
      agencies: leads.filter((x) => x.primaryType === "agency").length,
      brands: leads.filter((x) => x.primaryType === "brand").length,
      contacted: leads.length
        ? Math.round(
            (leads.filter((x) => x.status === "contacted").length /
              leads.length) *
              100,
          )
        : null,
      contactScore: leads.length
        ? Math.round(
            leads.reduce((sum, lead) => sum + lead.contactScore, 0) /
              leads.length,
          )
        : null,
    }),
    [leads],
  );
  const globePoints = useMemo<Lead[]>(() => {
    const discovered = discoveredLeads.map((item, index) => {
      const isBrand = item.primaryType === "brand";
      const agencyLocation = agencyMapLocations[item.displayName];
      const row = Math.floor(index / 10);
      const column = index % 10;
      const [city, countryCode, lat, lng] = isBrand
        ? ["US TikTok Shop market", "US", 25.5 + row * 2.35, -124 + column * 6.1]
        : agencyLocation || ["Directory location unavailable", "", -4 + row * 1.2, -24 + column * 3.8];
      return {
        id: `discovered-${item.id}`,
        displayName: item.displayName,
        websiteUrl: item.websiteUrl || item.sourceUrl,
        primaryType: item.primaryType,
        confidence: 70,
        contactScore: 0,
        status: "not_contacted" as const,
        description: `${item.sourceLabel}. Market-level map placement; not a precise headquarters coordinate.`,
        countryCode,
        regionGroup: countryCode === "US" ? "US" : countryCode === "GB" ? "UK" : "Other",
        city,
        lat,
        lng,
        precision: "market",
        contactChannel: "other",
        contactValue: "Evidence source",
        contactRole: "research",
        updatedAt: scrapeBatch?.updatedAt || "",
      };
    });
    return discovered.length ? discovered : leads;
  }, [discoveredLeads, leads, scrapeBatch?.updatedAt]);
  const regions = useMemo(
    () =>
      ["EU", "UK", "US", "SEA", "Other"].map(
        (name) =>
          [name, leads.filter((x) => x.regionGroup === name).length] as const,
      ),
    [leads],
  );
  const exportHref = useMemo(() => {
    const query = new URLSearchParams({
      format: "csv",
      minimumConfidence: String(minimum),
    });
    if (search) query.set("search", search);
    if (type !== "all") query.set("type", type);
    if (status !== "all") query.set("status", status);
    if (region) query.set("region", region);
    if (country) query.set("country", country);
    return `/api/leads?${query}`;
  }, [search, type, status, region, country, minimum]);
  async function updateStatus(lead: Lead, next: Lead["status"]) {
    setLeads((items) =>
      items.map((x) => (x.id === lead.id ? { ...x, status: next } : x)),
    );
    const response = await fetch("/api/leads", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: lead.id, status: next }),
    });
    if (!response.ok) {
      setNotice("Status update failed and was rolled back.");
      load();
    } else {
      const body = await response.json();
      setSelected((current) => (current?.id === lead.id ? body.item : current));
      setNotice("Status saved to SQLite.");
    }
  }
  async function remove(lead: Lead) {
    if (!confirm(`Delete ${lead.displayName}?`)) return;
    const response = await fetch(
      `/api/leads?id=${encodeURIComponent(lead.id)}`,
      { method: "DELETE" },
    );
    if (response.ok) {
      setSelected(null);
      load();
      setNotice("Lead deleted.");
    }
  }
  function filteredChange(change: () => void) {
    if (activeSelected) {
      setSelected(null);
      setNotice("Selection cleared because filters changed.");
    }
    change();
  }
  function reset() {
    setSearch("");
    setType("all");
    setStatus("all");
    setRegion("");
    setCountry("");
    setMinimum(0);
    setSelected(null);
  }
  function selectLead(lead: Lead) {
    setSelected(lead);
    if (innerWidth < 768) setMobilePanel("inspector");
  }
  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand">
          <span>
            <Target />
          </span>
          <div>
            <b>VISTRIUM</b>
            <small>Lead Tracker</small>
          </div>
        </div>
        <button className="workspace">
          Development · SQLite <ChevronDown />
        </button>
        <div className="switch" role="group" aria-label="Primary view">
          <button
            className={view === "globe" ? "active" : ""}
            onClick={() => setView("globe")}
          >
            <Globe2 />
            Globe
          </button>
          <button
            className={view === "table" ? "active" : ""}
            onClick={() => setView("table")}
          >
            <BarChart3 />
            Table
          </button>
        </div>
        <div className="actions">
          <ScrapeControl batch={scrapeBatch} onBatch={setScrapeBatch} />
          <span className="jobs">
            <i />
            {jobs.filter((x) => x.status === "queued").length} jobs
          </span>
          <button className="addButton" onClick={() => setAddOpen(true)}>
            <Plus />
            Add lead
          </button>
          <Theme />
          <button className="avatar">VL</button>
        </div>
        <button
          className="mobileMenu iconButton"
          aria-label="Open add lead"
          onClick={() => setAddOpen(true)}
        >
          <Plus />
        </button>
      </header>
      <div className="preview">
        LIVE LOCAL APPLICATION{" "}
        <span>
          {scrapeBatch?.status === "complete"
            ? `${scrapeBatch.discoveredBrands} brands + ${scrapeBatch.discoveredAgencies} agencies discovered · ${scrapeBatch.review} awaiting contact verification`
            : "SQLite persistence · evidence-gated web discovery"}
        </span>
      </div>
      {notice && (
        <button className="notice" onClick={() => setNotice("")}>
          {notice}
        </button>
      )}
      <div className="grid">
        <aside className="rail analytics">
          <div className="heading">
            <div>
              <small>OVERVIEW</small>
              <h2>Lead intelligence</h2>
            </div>
            <button onClick={load}>{loading ? "Loading…" : "Refresh"}</button>
          </div>
          <div className="kpis">
            <Kpi label="Discovered leads" value={discoveredLeads.length || metrics.total}>
              <Users />
            </Kpi>
            <Kpi label="Agencies" value={discoveredLeads.length ? discoveredLeads.filter(item => item.primaryType === "agency").length : metrics.agencies} tone="var(--agency)">
              <Building2 />
            </Kpi>
            <Kpi label="Brands" value={discoveredLeads.length ? discoveredLeads.filter(item => item.primaryType === "brand").length : metrics.brands} tone="var(--brand)">
              <Target />
            </Kpi>
            <Kpi
              label="Contacted"
              value={metrics.contacted === null ? "—" : `${metrics.contacted}%`}
              tone="var(--success)"
            >
              <BarChart3 />
            </Kpi>
            <Kpi
              label="Mapped"
              value={leads.length}
              tone="var(--focus)"
            >
              <Globe2 />
            </Kpi>
            <Kpi
              label="Avg. contact"
              value={metrics.contactScore ?? "—"}
              tone="var(--caution)"
            >
              <Target />
            </Kpi>
          </div>
          <section className="instrument">
            <div className="title">
              <small>REGION DISTRIBUTION</small>
              <b>{metrics.total}</b>
            </div>
            <div className="bars">
              {regions.map(([name, count]) => (
                <button
                  key={name}
                  onClick={() =>
                    filteredChange(() => {
                      setRegion(name);
                      setCountry("");
                    })
                  }
                >
                  <span>{name}</span>
                  <i>
                    <em
                      style={{
                        width: `${metrics.total ? (count / metrics.total) * 100 : 0}%`,
                      }}
                    />
                  </i>
                  <b>{count}</b>
                </button>
              ))}
            </div>
          </section>
          <section className="instrument slider">
            <div className="title">
              <small>MIN. CONFIDENCE</small>
              <b>{minimum}+</b>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={minimum}
              onChange={(e) =>
                filteredChange(() => setMinimum(Number(e.target.value)))
              }
              aria-label="Minimum confidence"
            />
            <div>
              <span>0</span>
              <span>100</span>
            </div>
          </section>
        </aside>
        <section className="viewport" aria-label="Lead workspace">
          <div className="mapMeta">
            <span>
              {view === "globe" ? "GLOBAL COVERAGE" : "LEAD REGISTRY"}
            </span>
            <p>
              <b>{view === "table" ? discoveredLeads.length : globePoints.length}</b>{" "}
              {view === "table" ? "discovered leads" : "market-mapped leads"} <i /> SQLite-backed
            </p>
          </div>
          {view === "globe" ? (
            <div className="stage">
              <div className="orbit one" />
              <div className="orbit two" />
              <GlobeViewport
                ref={globeRef}
                rotating={rotating}
                points={globePoints}
                selectedId={activeSelected?.id}
                onSelect={(lead) => discoveredLeads.length ? setNotice(`${lead.displayName}: market-level placement. Open Table for evidence.`) : selectLead(lead)}
              />
            </div>
          ) : discoveredLeads.length ? (
            <DiscoveryTable items={discoveredLeads} />
          ) : (
            <LeadTable
              leads={leads}
              onSelect={selectLead}
              onStatus={updateStatus}
              onDelete={remove}
            />
          )}{" "}
          {view === "globe" && (
            <>
              <div className="toolbar">
                <button
                  onClick={() => setRotating(!rotating)}
                  aria-label={rotating ? "Pause rotation" : "Play rotation"}
                >
                  {rotating ? <Pause /> : <Play />}
                </button>
                <button
                  onClick={() => globeRef.current?.zoomIn()}
                  aria-label="Zoom in"
                >
                  <ZoomIn />
                </button>
                <button
                  onClick={() => globeRef.current?.zoomOut()}
                  aria-label="Zoom out"
                >
                  <ZoomOut />
                </button>
                <button
                  onClick={() => globeRef.current?.reset()}
                  aria-label="Reset camera"
                >
                  <RotateCcw />
                </button>
              </div>
              <div className="pinLegend">
                <span>
                  <i className="aDot" />
                  Agency
                </span>
                <span>
                  <i className="bSquare" />
                  Brand
                </span>
                  <small>{globePoints.length} mapped</small>
              </div>
            </>
          )}
        </section>
        <aside className="rail controls">
          <div className="heading">
            <div>
              <small>CONTROLS</small>
              <h2>Refine intelligence</h2>
            </div>
            <button onClick={reset}>Reset all</button>
          </div>
          <div className="fields">
            <label>
              Region group
              <select
                aria-label="Region group"
                value={region}
                onChange={(e) =>
                  filteredChange(() => {
                    setRegion(e.target.value);
                    setCountry("");
                  })
                }
              >
                <option value="">All regions</option>
                {facets.regions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value} ({item.count})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Country
              <select
                aria-label="Country"
                value={country}
                onChange={(e) =>
                  filteredChange(() => setCountry(e.target.value))
                }
              >
                <option value="">All countries</option>
                {facets.countries.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.value} ({item.count})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Lead type
              <select
                value={type}
                onChange={(e) => filteredChange(() => setType(e.target.value))}
              >
                <option value="all">Agency & brand</option>
                <option value="agency">Agency</option>
                <option value="brand">Brand</option>
              </select>
            </label>
            <label>
              Contact status
              <select
                value={status}
                onChange={(e) =>
                  filteredChange(() => setStatus(e.target.value))
                }
              >
                <option value="all">Any status</option>
                <option value="contacted">Contacted</option>
                <option value="not_contacted">Not contacted</option>
              </select>
            </label>
          </div>
          {(search ||
            region ||
            country ||
            type !== "all" ||
            status !== "all" ||
            minimum > 0) && (
            <div className="filterChips" aria-label="Active filters">
              {search && (
                <button onClick={() => setSearch("")}>
                  Search: {search}
                  <X />
                </button>
              )}
              {region && (
                <button
                  onClick={() => {
                    setRegion("");
                    setCountry("");
                  }}
                >
                  Region: {region}
                  <X />
                </button>
              )}
              {country && (
                <button onClick={() => setCountry("")}>
                  Country: {country}
                  <X />
                </button>
              )}
              {type !== "all" && (
                <button onClick={() => setType("all")}>
                  Type: {type}
                  <X />
                </button>
              )}
              {status !== "all" && (
                <button onClick={() => setStatus("all")}>
                  Status
                  <X />
                </button>
              )}
              {minimum > 0 && (
                <button onClick={() => setMinimum(0)}>
                  Confidence: {minimum}+<X />
                </button>
              )}
            </div>
          )}
          <div className="railActions">
            <button className="primaryAction" onClick={() => setAddOpen(true)}>
              <Plus />
              Add lead
            </button>
            <a href={exportHref} download>
              <Download />
              Export CSV
            </a>
          </div>
          <ScraperPanel jobs={jobs} onChange={loadJobs} />
          {scrapeBatch && (
            <section className="discoverySummary">
              <div className="title">
                <small>DISCOVERY QUEUE</small>
                <b>{scrapeBatch.status}</b>
              </div>
              <div className="discoveryCounts">
                <span><b>{scrapeBatch.discoveredBrands}</b>brands found</span>
                <span><b>{scrapeBatch.discoveredAgencies}</b>agencies found</span>
                <span><b>{scrapeBatch.duplicates}</b>duplicates</span>
                <span><b>{scrapeBatch.review}</b>need verification</span>
              </div>
              <p>{scrapeBatch.message || "Preparing source candidates…"}</p>
            </section>
          )}
          {activeSelected ? (
            <section className="selected">
              <div>
                <span className={activeSelected.primaryType}>
                  <Building2 />
                  {activeSelected.primaryType}
                </span>
                <small>{activeSelected.confidence} confidence</small>
              </div>
              <h3>{activeSelected.displayName}</h3>
              <p>
                {activeSelected.city}, {activeSelected.countryCode} ·{" "}
                {activeSelected.precision}
              </p>
              <div className="score">
                <i style={{ width: `${activeSelected.confidence}%` }} />
              </div>
              <dl>
                <div>
                  <dt>Public contact</dt>
                  <dd>{activeSelected.contactValue}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>{activeSelected.contactRole}</dd>
                </div>
                <div>
                  <dt>Contact score</dt>
                  <dd>{activeSelected.contactScore}</dd>
                </div>
              </dl>
              <select
                aria-label="Selected lead status"
                value={activeSelected.status}
                onChange={(e) =>
                  updateStatus(activeSelected, e.target.value as Lead["status"])
                }
              >
                <option value="not_contacted">Not contacted</option>
                <option value="contacted">Contacted</option>
              </select>
              <div className="inspectorActions">
                <button onClick={() => setEditOpen(true)}>
                  <Pencil />
                  Edit record
                </button>
                <a
                  href={activeSelected.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open website
                </a>
              </div>
            </section>
          ) : (
            <section className="registry">
              <small>SELECTED LEAD</small>
              <b>Choose a pin or table row</b>
              <p>Details and status controls appear here.</p>
            </section>
          )}
        </aside>
      </div>
      <nav className="mobileNav" aria-label="Mobile navigation">
        <button
          className={view === "globe" ? "active" : ""}
          onClick={() => {
            setView("globe");
            setMobilePanel("none");
          }}
        >
          <Globe2 />
          Globe
        </button>
        <button
          className={view === "table" ? "active" : ""}
          onClick={() => {
            setView("table");
            setMobilePanel("none");
          }}
        >
          <Users />
          Leads
        </button>
        <button onClick={() => setAddOpen(true)}>
          <Plus />
          Add
        </button>
        <button
          className={mobilePanel === "filters" ? "active" : ""}
          onClick={() => setMobilePanel("filters")}
        >
          <Filter />
          Tools
        </button>
      </nav>
      {mobilePanel !== "none" && (
        <section
          className="mobileSheet"
          aria-label={
            mobilePanel === "filters"
              ? "Mobile filters"
              : "Mobile lead inspector"
          }
        >
          <header>
            <div>
              <small>
                {mobilePanel === "filters"
                  ? "FILTERS & EXPORT"
                  : "SELECTED LEAD"}
              </small>
              <h2>
                {mobilePanel === "filters"
                  ? "Refine intelligence"
                  : activeSelected?.displayName || "No lead selected"}
              </h2>
            </div>
            <button
              onClick={() => setMobilePanel("none")}
              aria-label="Close mobile sheet"
            >
              <X />
            </button>
          </header>
          {mobilePanel === "filters" ? (
            <>
              <div className="mobileSheetFields">
                <label>
                  Region group
                  <select
                    value={region}
                    onChange={(e) => {
                      setRegion(e.target.value);
                      setCountry("");
                    }}
                  >
                    <option value="">All regions</option>
                    {facets.regions.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.value}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Country
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                  >
                    <option value="">All countries</option>
                    {facets.countries.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.value}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Lead type
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                  >
                    <option value="all">All types</option>
                    <option value="agency">Agency</option>
                    <option value="brand">Brand</option>
                  </select>
                </label>
                <label>
                  Contact status
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    <option value="all">Any status</option>
                    <option value="contacted">Contacted</option>
                    <option value="not_contacted">Not contacted</option>
                  </select>
                </label>
              </div>
              <div className="mobileSheetActions">
                <button onClick={reset}>Reset all</button>
                <a href={exportHref} download>
                  <Download />
                  Export CSV
                </a>
              </div>
            </>
          ) : activeSelected ? (
            <>
              <p>
                {activeSelected.city}, {activeSelected.countryCode} ·{" "}
                {activeSelected.confidence} confidence
              </p>
              <dl>
                <div>
                  <dt>Contact</dt>
                  <dd>{activeSelected.contactValue}</dd>
                </div>
                <div>
                  <dt>Role</dt>
                  <dd>{activeSelected.contactRole}</dd>
                </div>
              </dl>
              <select
                aria-label="Mobile selected lead status"
                value={activeSelected.status}
                onChange={(e) =>
                  updateStatus(activeSelected, e.target.value as Lead["status"])
                }
              >
                <option value="not_contacted">Not contacted</option>
                <option value="contacted">Contacted</option>
              </select>
              <button
                className="primaryAction"
                onClick={() => {
                  setMobilePanel("none");
                  setEditOpen(true);
                }}
              >
                <Pencil />
                Edit record
              </button>
            </>
          ) : (
            <p>Select a globe pin or lead row first.</p>
          )}
        </section>
      )}
      {addOpen && (
        <AddLead
          onClose={() => setAddOpen(false)}
          onCreated={(lead) => {
            setAddOpen(false);
            reset();
            setSelected(lead);
            load();
            setNotice("Lead saved to SQLite and added to the globe.");
          }}
        />
      )}
      {editOpen && activeSelected && (
        <EditLead
          lead={activeSelected}
          onClose={() => setEditOpen(false)}
          onSaved={(lead) => {
            setEditOpen(false);
            setSelected(lead);
            load();
            setNotice("Lead changes saved to SQLite.");
          }}
        />
      )}
    </main>
  );
}
