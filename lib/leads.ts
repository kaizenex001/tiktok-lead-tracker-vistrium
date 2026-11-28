export type LeadType = "agency" | "brand";
export type ContactStatus = "contacted" | "not_contacted";
export type Lead = {
  id: string;
  displayName: string;
  websiteUrl: string;
  primaryType: LeadType;
  confidence: number;
  contactScore: number;
  status: ContactStatus;
  description: string;
  countryCode: string;
  regionGroup: string;
  city: string;
  lat: number;
  lng: number;
  precision: string;
  contactChannel: string;
  contactValue: string;
  contactRole: string;
  updatedAt: string;
};

export type CreateLeadInput = Omit<Lead, "id" | "updatedAt">;

export type CrawlJob = {
  id: string;
  inputUrl: string;
  canonicalUrl: string;
  status: "queued" | "running" | "review" | "canceled" | "failed";
  progress: number;
  errorCode: string | null;
  result: CrawlResult | null;
  createdAt: string;
};

export type CrawlResult = {
  finalUrl: string;
  title: string;
  description: string;
  textExcerpt: string;
  keywordHits: string[];
  contactHints: string[];
  observedAt: string;
};

export type ScrapeBatch = {
  id: string;
  status: "running" | "complete" | "failed";
  progress: number;
  targetBrands: number;
  targetAgencies: number;
  discoveredBrands: number;
  discoveredAgencies: number;
  acceptedBrands: number;
  acceptedAgencies: number;
  duplicates: number;
  review: number;
  rejected: number;
  processed: number;
  totalCandidates: number;
  message: string;
  createdAt: string;
  updatedAt: string;
};

export type DiscoveredLead = {
  id: string;
  displayName: string;
  primaryType: LeadType;
  sourceUrl: string;
  sourceLabel: string;
  state: "pending" | "review" | "rejected" | "duplicate" | "promoted";
  reason: string;
  websiteUrl: string | null;
  category: string | null;
};
