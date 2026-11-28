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
