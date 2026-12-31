import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { test as base } from "@playwright/test";
import { CoverageReport } from "monocart-coverage-reports";
import coverage from "../coverage.config.mjs";

/** test mit Abdeckungsmessung: bei COVERAGE=1 sammelt Chromium, welcher Code lief (npm run coverage). */
export const test = base.extend({
  page: async ({ page }, use) => {
    if (!process.env.COVERAGE) return use(page);
    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    await new CoverageReport(coverage).add(await page.coverage.stopJSCoverage());
  },
});
export { expect } from "@playwright/test";

export const FAKE = readFileSync(fileURLToPath(new URL("./fake-db.js", import.meta.url)), "utf8");

/** Seite mit Attrappe statt Supabase öffnen. opts: { email, words, tests }; email null = abgemeldet. */
export async function open(page, hash = "", opts = {}) {
  const cfg = { email: "lerner@example.com", ...opts };
  await page.addInitScript(c => { window.__fake = c; }, cfg);
  await page.route("**/db.js", r => r.fulfill({ contentType: "text/javascript", body: FAKE }));
  await page.goto("/" + hash);
}
