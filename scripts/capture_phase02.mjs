import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const sizes = [[360,800],[390,844],[768,1024],[1024,768],[1280,800],[1440,900],[1920,1080]];
const out = "docs/phase-02/screenshots";
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: "msedge", headless: true });
for (const theme of ["dark", "light"]) {
  for (const [width, height] of sizes) {
    const context = await browser.newContext({ viewport: { width, height }, colorScheme: theme });
    await context.addInitScript((value) => localStorage.setItem("vistrium-theme", value), theme);
    const page = await context.newPage();
    await page.goto("http://127.0.0.1:4174", { waitUntil: "networkidle" });
    await page.waitForFunction(() => {
      const label = document.querySelector(".realGlobe")?.getAttribute("aria-label") || "";
      return /showing [1-9]\d* leads/.test(label);
    }, null, { timeout: 15000 });
    await page.locator(".realGlobe canvas").waitFor({ timeout: 15000 });
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    if (overflow) throw new Error(`Horizontal overflow at ${width}x${height} ${theme}`);
    await page.screenshot({ path: `${out}/${theme}-${width}x${height}.png`, fullPage: true });
    await context.close();
  }
}
await browser.close();
console.log(`Captured ${sizes.length * 2} screenshots with no horizontal overflow.`);
