import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

export const FAKE = readFileSync(fileURLToPath(new URL("./fake-db.js", import.meta.url)), "utf8");

/** Seite mit Attrappe statt Supabase öffnen. opts: { email, words, tests }; email null = abgemeldet. */
export async function open(page, hash = "", opts = {}) {
  const cfg = { email: "lerner@example.com", ...opts };
  await page.addInitScript(c => { window.__fake = c; }, cfg);
  await page.route("**/db.js", r => r.fulfill({ contentType: "text/javascript", body: FAKE }));
  await page.goto("/" + hash);
}
