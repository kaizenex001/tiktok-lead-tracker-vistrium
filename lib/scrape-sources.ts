import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ScrapeCandidateInput } from "./sqlite";

const brandSource = "https://tokconnect.com/trends/tiktok-shop/top-shops/";
const agencySource = "https://ecommerceguide.com/agencies/tiktok-shop/";

const agencies = [
  ["Pattern", "https://au.pattern.com"],
  ["ToWebOrNotToWeb", "https://towebornottoweb.com"],
  ["IF. Agency", "https://ifagency.com"],
  ["Krolog Inc.", "https://www.krolog.com"],
  ["Pro Marketer", "https://www.promarketer.ca"],
  ["Change Marketing", "https://changemarketing.co.uk"],
  ["Toucan Ecommerce", "https://www.toucanecommerce.com"],
  ["Amazon Consultant", "https://amazon-consultant.co.uk"],
  ["VML", "https://www.vml.com"],
  ["Cake Agency", "https://apex-ecommerce.co.uk"],
  ["Cake", "https://www.cake.agency"],
  ["Adnomics", "https://www.adnomics.co.uk"],
  ["Hunter Digital", "https://hunterdigitalmarketing.com"],
  ["Davies Meyer", "https://daviesmeyer.com"],
  ["Leeside Digital", "https://www.leeside.digital"],
  ["TipTop Global Ventures", "https://www.tiptopglobalventures.com"],
  ["Media Elephant", "https://themediaelephant.com"],
  ["SPCTEK", "https://www.spctek.com"],
  ["Boosteo", "https://boosteo.es"],
  ["MyTeamz", "https://www.myteamz.co.uk"],
  ["Juggernaut Commerce", "https://juggernautcommerce.com.au"],
  ["Ecom Development NYC", "https://ecomdevelopment.us"],
  ["EcommTech LTD", "https://ecommtechltd.com"],
  ["SEO 2 DEV", "https://seo2dev.co.uk"],
  ["Success Ecom", "https://successecom.co"],
  ["The Rocket Retail", "https://therocketretail.com"],
  ["Conversionex", "https://www.conversionex.com"],
  ["Go Massive", "https://go-massive.com"],
  ["Automated Investments Group", "https://automatedinvestmentgroup.com"],
  ["Ransen", "https://ransen.ca"],
  ["Innovative Hub Singapore", "https://innovativehub.com.sg"],
  ["Suntech Digital", "https://suntech-digital.com"],
] as const;

function csvLine(line: string) {
  const out: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        value += '"';
        i++;
      } else quoted = !quoted;
    } else if (char === "," && !quoted) {
      out.push(value);
      value = "";
    } else value += char;
  }
  out.push(value);
  return out;
}
export function loadScrapeCandidates(): ScrapeCandidateInput[] {
  const file = path.join(
    process.cwd(),
    "data",
    "sources",
    "tokconnect-top-shops-2026-11-25.csv",
  );
  const [header, ...lines] = readFileSync(file, "utf8").trim().split(/\r?\n/);
  const columns = csvLine(header);
  const brands = lines.map((line) => {
    const values = csvLine(line);
    const row = Object.fromEntries(
      columns.map((key, index) => [key, values[index]]),
    );
    return {
      key: `brand:${String(row.shop)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}`,
      displayName: row.shop,
      primaryType: "brand" as const,
      sourceUrl: brandSource,
      sourceLabel:
        "TokConnect Top 100 TikTok Shop US sellers · data through 2026-11-25",
      payload: row,
    };
  });
  const agencyCandidates = agencies.map(([name, website]) => ({
    key: `agency:${new URL(website).hostname.replace(/^www\./, "")}`,
    displayName: name,
    primaryType: "agency" as const,
    sourceUrl: agencySource,
    sourceLabel:
      "EcommerceGuide TikTok Shop agency directory · read September 2026",
    payload: { website, directory: agencySource },
  }));
  return [...brands, ...agencyCandidates];
}
