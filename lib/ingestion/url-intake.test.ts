import { describe, expect, it } from "vitest";
import { canonicalizeIntakeUrl, isPublicAddress, prepareUrlIntake, UnsafeUrlError, validateRedirect } from "./url-intake";

const publicDns = async () => [{ address: "93.184.216.34", family: 4 as const }];

describe("URL intake", () => {
  it("canonicalizes an allowed URL deterministically", () => {
    expect(canonicalizeIntakeUrl(" https://www.Example.com/services/?utm_source=x&b=2&a=1#team ").toString()).toBe("https://example.com/services?a=1&b=2");
  });
  it.each(["file:///etc/passwd", "ftp://example.com/file", "javascript:alert(1)"])("rejects forbidden scheme %s", (value) => {
    expect(() => canonicalizeIntakeUrl(value)).toThrowError(expect.objectContaining({ code: "forbidden_scheme" }));
  });
  it("rejects embedded credentials and non-web ports", () => {
    expect(() => canonicalizeIntakeUrl("https://user:pass@example.com")).toThrowError(expect.objectContaining({ code: "credentials_not_allowed" }));
    expect(() => canonicalizeIntakeUrl("https://example.com:8443")).toThrowError(expect.objectContaining({ code: "port_not_allowed" }));
  });
  it.each(["http://localhost", "http://service.internal", "http://printer.local"])("rejects blocked hostname %s", (value) => {
    expect(() => canonicalizeIntakeUrl(value)).toThrowError(expect.objectContaining({ code: "blocked_hostname" }));
  });
  it.each(["127.0.0.1", "10.0.0.1", "169.254.169.254", "172.16.1.1", "192.168.1.1", "0.0.0.0", "::1", "fc00::1", "fe80::1", "::ffff:127.0.0.1", "2001:db8::1"])("blocks non-public address %s", (address) => {
    expect(isPublicAddress(address)).toBe(false);
  });
  it.each(["1.1.1.1", "8.8.8.8", "2606:4700:4700::1111"])("allows public address %s", (address) => {
    expect(isPublicAddress(address)).toBe(true);
  });
  it("resolves and returns a canonical intake record", async () => {
    await expect(prepareUrlIntake("https://www.example.com/?fbclid=x", publicDns)).resolves.toEqual({ canonicalUrl: "https://example.com/", canonicalDomain: "example.com", addresses: [{ address: "93.184.216.34", family: 4 }] });
  });
  it("fails closed when any DNS answer is private", async () => {
    const rebindingDns = async () => [{ address: "93.184.216.34", family: 4 as const }, { address: "127.0.0.1", family: 4 as const }];
    await expect(prepareUrlIntake("https://example.com", rebindingDns)).rejects.toMatchObject({ code: "private_address" });
  });
  it("blocks bracketed IPv6 literals without consulting DNS", async () => {
    let resolved = false;
    await expect(prepareUrlIntake("http://[::1]", async () => { resolved = true; return []; })).rejects.toMatchObject({ code: "private_address" });
    expect(resolved).toBe(false);
  });
  it("fails closed on empty or failed DNS", async () => {
    await expect(prepareUrlIntake("https://example.com", async () => [])).rejects.toMatchObject({ code: "dns_failed" });
    await expect(prepareUrlIntake("https://example.com", async () => { throw new Error("offline"); })).rejects.toBeInstanceOf(UnsafeUrlError);
  });
  it("revalidates every redirect target", async () => {
    await expect(validateRedirect("http://169.254.169.254/latest/meta-data", publicDns)).rejects.toMatchObject({ code: "private_address" });
  });
});
