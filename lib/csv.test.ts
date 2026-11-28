import {describe,expect,it} from "vitest";
import {leadsToCsv} from "./csv";
import type {Lead} from "./leads";
const lead:Lead={id:"1",displayName:"=IMPORTXML(evil)",websiteUrl:"https://example.com",primaryType:"agency",confidence:80,contactScore:70,status:"not_contacted",description:'Quoted "value"',countryCode:"GB",regionGroup:"UK",city:"London",lat:51.5,lng:-.1,precision:"city",contactChannel:"email",contactValue:"sales@example.com",contactRole:"sales",updatedAt:"2026-01-01"};
describe("CSV export",()=>{it("escapes formulas, quotes, and includes a UTF-8 BOM",()=>{const csv=leadsToCsv([lead]);expect(csv.startsWith("\uFEFF")).toBe(true);expect(csv).toContain('"\'=IMPORTXML(evil)"');expect(csv).toContain('"Quoted ""value"""')})});
