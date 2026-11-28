import { isIP } from "node:net";

const TRACKING_KEY = /^(utm_.+|gclid|fbclid|msclkid|mc_cid|mc_eid|ref|referrer)$/i;
const BLOCKED_HOST_SUFFIX = /(^|\.)(localhost|local|internal|home|lan)$/i;

export type ResolvedAddress = { address: string; family: 4 | 6 };
export type HostResolver = (hostname: string) => Promise<ResolvedAddress[]>;
export type IntakeResult = {
  canonicalUrl: string;
  canonicalDomain: string;
  addresses: ResolvedAddress[];
};

export class UnsafeUrlError extends Error {
  constructor(public readonly code: "invalid_url" | "forbidden_scheme" | "credentials_not_allowed" | "port_not_allowed" | "blocked_hostname" | "dns_failed" | "private_address") {
    super(code);
    this.name = "UnsafeUrlError";
  }
}

function parseIpv4(address: string) {
  const parts = address.split(".");
  if (parts.length !== 4) return null;
  const octets = parts.map(Number);
  if (octets.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
  return octets;
}

function blockedIpv4(address: string) {
  const value = parseIpv4(address);
  if (!value) return true;
  const [a, b, c] = value;
  return a === 0 || a === 10 || a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && c === 0) ||
    (a === 192 && b === 0 && c === 2) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    a >= 224;
}

function expandIpv6(address: string) {
  const normalized = address.toLowerCase().split("%")[0];
  const [left, right = ""] = normalized.split("::");
  if (normalized.split("::").length > 2) return null;
  const leftParts = left ? left.split(":") : [];
  const rightParts = right ? right.split(":") : [];
  const missing = 8 - leftParts.length - rightParts.length;
  if (missing < 0 || (!normalized.includes("::") && missing !== 0)) return null;
  const parts = [...leftParts, ...Array(missing).fill("0"), ...rightParts];
  if (parts.length !== 8 || parts.some((part) => !/^[0-9a-f]{1,4}$/.test(part))) return null;
  return parts.map((part) => Number.parseInt(part, 16));
}

function blockedIpv6(address: string) {
  const value = expandIpv6(address);
  if (!value) return true;
  const [first] = value;
  const isUnspecifiedOrLoopback = value.slice(0, 7).every((part) => part === 0) && (value[7] === 0 || value[7] === 1);
  const mappedIpv4 = value.slice(0, 5).every((part) => part === 0) && value[5] === 0xffff;
  if (mappedIpv4) return blockedIpv4(`${value[6] >> 8}.${value[6] & 255}.${value[7] >> 8}.${value[7] & 255}`);
  const isDocumentation = first === 0x2001 && value[1] === 0x0db8;
  return isUnspecifiedOrLoopback || isDocumentation || (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80 || (first & 0xff00) === 0xff00;
}

export function isPublicAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return !blockedIpv4(address);
  if (family === 6) return !blockedIpv6(address);
  return false;
}

export function canonicalizeIntakeUrl(input: string) {
  let url: URL;
  try { url = new URL(input.trim()); } catch { throw new UnsafeUrlError("invalid_url"); }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new UnsafeUrlError("forbidden_scheme");
  if (url.username || url.password) throw new UnsafeUrlError("credentials_not_allowed");
  if (url.port && !((url.protocol === "http:" && url.port === "80") || (url.protocol === "https:" && url.port === "443"))) throw new UnsafeUrlError("port_not_allowed");
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if (!hostname || BLOCKED_HOST_SUFFIX.test(hostname)) throw new UnsafeUrlError("blocked_hostname");
  url.hostname = hostname.replace(/^www\./, "");
  url.hash = "";
  for (const key of [...url.searchParams.keys()]) if (TRACKING_KEY.test(key)) url.searchParams.delete(key);
  url.searchParams.sort();
  if (url.pathname !== "/") url.pathname = url.pathname.replace(/\/+$/, "");
  return url;
}

export async function prepareUrlIntake(input: string, resolveHost: HostResolver): Promise<IntakeResult> {
  const url = canonicalizeIntakeUrl(input);
  const lookupHostname = url.hostname.replace(/^\[|\]$/g, "");
  const literalFamily = isIP(lookupHostname);
  let addresses: ResolvedAddress[];
  if (literalFamily) addresses = [{ address: lookupHostname, family: literalFamily as 4 | 6 }];
  else {
    try { addresses = await resolveHost(lookupHostname); } catch { throw new UnsafeUrlError("dns_failed"); }
  }
  if (!addresses.length) throw new UnsafeUrlError("dns_failed");
  if (addresses.some(({ address }) => !isPublicAddress(address))) throw new UnsafeUrlError("private_address");
  return { canonicalUrl: url.toString(), canonicalDomain: lookupHostname, addresses };
}

export async function validateRedirect(target: string, resolveHost: HostResolver) {
  return prepareUrlIntake(target, resolveHost);
}
