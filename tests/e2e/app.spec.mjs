import { test, expect } from "@playwright/test";
import { open } from "./helpers.js";
import { BASIS } from "../../words.js";

const WORDS = [["la casa", "das Haus", "Mi casa es grande.", "Mein Haus ist groß."], ["el perro", "der Hund"], ["la sandía", "die Wassermelone"]];

test("Anmeldung: falsches Passwort meldet Fehler, richtiges meldet an und zeigt die E-Mail", async ({ page }) => {
  await open(page, "", { email: null });
  await expect(page.getByRole("heading", { name: "Anmelden" })).toBeVisible();
  await expect(page.locator("nav")).toBeHidden();
  await page.getByLabel("E-Mail").fill("bvb@example.com");
  await page.getByLabel("Passwort").fill("falsch");
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.getByText("E-Mail oder Passwort stimmt nicht.")).toBeVisible();
  await page.getByLabel("Passwort").fill("richtig");
  await page.getByRole("button", { name: "Anmelden" }).click();
  await expect(page.locator("#user")).toHaveText("bvb@example.com");
  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page.getByRole("heading", { name: "Anmelden" })).toBeVisible();
  await expect(page.locator("#user")).toHaveText("");
});

test("Startpaket übernehmen füllt die Vokabeln", async ({ page }) => {
  await open(page, "#lernen");
  await page.getByRole("button", { name: "Startpaket übernehmen" }).click();
  await expect(page.locator("#toast")).toHaveText(`${BASIS.length} Wörter übernommen`);
  await expect(page.locator(".word")).toHaveText(BASIS[0][0]);
  await page.getByRole("navigation").getByRole("link", { name: "Vokabeln" }).click();
  await expect(page.locator("#list li")).toHaveCount(BASIS.length);
});

test("Lernen: aufdecken, bewerten, nächste Karte; Tastatur 1–4", async ({ page }) => {
  await open(page, "#lernen", { words: WORDS });
  await expect(page.locator(".word")).toHaveText("la casa");
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await expect(page.locator(".de")).toHaveText("das Haus");
  await page.getByRole("button", { name: /^Gut/ }).click();
  await expect(page.locator(".word")).toHaveText("el perro");
  expect(await page.evaluate(() => __db.words[0].interval)).toBe(1);
  await page.keyboard.press(" ");
  await page.keyboard.press("4");
  await expect(page.locator(".word")).toHaveText("la sandía");
  expect(await page.evaluate(() => __db.words[1].interval)).toBe(3);
});

test("Vokabeln: anlegen, Dublette ablehnen, ändern, löschen", async ({ page }) => {
  await open(page, "#vokabeln", { words: WORDS });
  await page.getByLabel("Spanisch").fill("la manzana");
  await page.getByLabel("Deutsch").fill("der Apfel");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.locator("#toast")).toHaveText("Gespeichert: la manzana");
  await expect(page.getByLabel("Spanisch")).toBeFocused();
  await page.getByLabel("Spanisch").fill("la manzana");
  await page.getByLabel("Deutsch").fill("der Apfel");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.locator("#err")).toContainText("steht schon in deiner Liste");
  await page.getByRole("button", { name: /la manzana/ }).click();
  await page.getByLabel("Deutsch").fill("der Apfel, die Äpfel");
  await page.getByRole("button", { name: "Ändern" }).click();
  await expect(page.getByRole("button", { name: /der Apfel, die Äpfel/ })).toBeVisible();
  page.once("dialog", d => d.accept());
  await page.getByRole("button", { name: /la manzana/ }).click();
  await page.getByRole("button", { name: "Löschen" }).click();
  await expect(page.getByRole("button", { name: /la manzana/ })).toHaveCount(0);
  await page.getByRole("searchbox").fill("hund");
  await expect(page.locator("#list li")).toHaveCount(1);
});

test("Test: 15 Fragen (oder weniger), Akzent-Hinweis, Ergebnis mit Statistik", async ({ page }) => {
  await open(page, "#test", { words: WORDS });
  await page.getByRole("button", { name: "Test starten" }).click();
  for (let i = 0; i < WORDS.length; i++) {
    const de = await page.locator(".de.big").textContent();
    const answer = { "das Haus": "casa", "der Hund": "gato", "die Wassermelone": "sandia" }[de];
    await page.getByLabel("Auf Spanisch").fill(answer);
    await page.getByRole("button", { name: "Prüfen" }).click();
    if (de === "die Wassermelone") await expect(page.locator(".verdict")).toContainText("achte auf die Akzente");
    if (de === "der Hund") await expect(page.locator(".verdict")).toContainText("Leider falsch");
    await page.getByRole("button", { name: /Weiter|Ergebnis ansehen/ }).click();
  }
  await expect(page.locator(".word")).toHaveText("2 von 3");
  await expect(page.getByRole("heading", { name: "Statistik" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Häufigste Fehler" })).toBeVisible();
  expect(await page.evaluate(() => __db.tests.length)).toBe(1);
});

test("Verben: Filter, Suche, markierte unregelmäßige Formen", async ({ page }) => {
  await open(page, "#verben");
  await expect(page.locator("details.verb")).toHaveCount(50);
  await page.getByRole("button", { name: "Unregelmäßig", exact: true }).click();
  await expect(page.locator("details.verb")).toHaveCount(25);
  await page.getByRole("searchbox").fill("tener");
  await page.locator("details.verb summary").first().click();
  await expect(page.locator("details.verb[open] mark")).toHaveText(["tengo", "tienes", "tiene", "tienen"]);
});

test("Dunkelmodus: Schalter wechselt und bleibt nach Neuladen", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await open(page, "#lernen");
  const sw = page.getByRole("switch", { name: "Dunkelmodus" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe("rgb(242, 242, 247)");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  expect(await bg()).toBe("rgb(0, 0, 0)");
  await page.reload();
  await expect(page.getByRole("switch", { name: "Dunkelmodus" })).toHaveAttribute("aria-checked", "true");
  expect(await bg()).toBe("rgb(0, 0, 0)");
  expect(await page.locator('meta[name="theme-color"]').getAttribute("content")).toBe("#000000");
});

test("Aufs Handy speichern: Anleitung öffnet und schließt", async ({ page }) => {
  await page.addInitScript(() => addEventListener("beforeinstallprompt", e => e.stopImmediatePropagation(), { capture: true }));
  await open(page, "#lernen");
  await page.getByRole("button", { name: "Aufs Handy speichern" }).click();
  const dlg = page.getByRole("dialog", { name: "Aufs Handy speichern" });
  await expect(dlg).toBeVisible();
  await dlg.getByRole("button", { name: "Verstanden" }).click();
  await expect(dlg).toBeHidden();
});

test("Keine Fehler in der Konsole beim Durchklicken aller Bereiche", async ({ page }) => {
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => m.type() === "error" && errors.push(m.text()));
  await open(page, "#lernen", { words: WORDS });
  for (const name of ["Test", "Vokabeln", "Verben", "Lernen"]) {
    await page.getByRole("navigation").getByRole("link", { name }).click();
    await expect(page.getByRole("navigation").getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
  expect(errors).toEqual([]);
});

// Spracherkennung nachgebildet: liefert beim Start die Varianten aus window.__heard
const fakeSpeech = heard => {
  window.__heard = heard;
  window.webkitSpeechRecognition = window.SpeechRecognition = class {
    start() {
      window.__srLang = this.lang;
      setTimeout(() => {
        if (window.__heard === "no-speech") { this.onerror?.({ error: "no-speech" }); }
        else { const r = window.__heard.map(t => ({ transcript: t })); this.onresult?.({ results: [r] }); }
        this.onend?.();
      }, 50);
    }
    stop() { this.onend?.(); }
    abort() { this.onerror?.({ error: "aborted" }); this.onend?.(); }
  };
};

test("Test per Sprache: Mikrofon hört Spanisch, richtige Variante zählt", async ({ page }) => {
  await page.addInitScript(fakeSpeech, ["el gato", "el pato"]);
  await open(page, "#test", { words: [["el pato", "die Ente"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Antwort sprechen" }).click();
  await expect(page.locator(".verdict")).toContainText("Richtig");
  await expect(page.getByLabel("Auf Spanisch")).toHaveValue("el pato");
  expect(await page.evaluate(() => window.__srLang)).toBe("es-ES");
  await expect(page.getByRole("button", { name: "Antwort sprechen" })).toHaveCount(0); // nach dem Prüfen weg
});

test("Test per Sprache: falsch Gehörtes ist falsch, Stille gibt einen Hinweis", async ({ page }) => {
  await page.addInitScript(fakeSpeech, "no-speech");
  await open(page, "#test", { words: [["el perro", "der Hund"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Antwort sprechen" }).click();
  await expect(page.locator("#toast")).toContainText("Nichts gehört");
  await expect(page.locator(".verdict")).toHaveCount(0);
  await page.evaluate(() => { window.__heard = ["el gato"]; });
  await page.getByRole("button", { name: "Antwort sprechen" }).click();
  await expect(page.locator(".verdict")).toContainText("Leider falsch");
});

test("Ohne Spracherkennung im Browser gibt es nur das Eintippen", async ({ page }) => {
  await page.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; });
  await open(page, "#test", { words: [["el perro", "der Hund"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await expect(page.getByLabel("Auf Spanisch")).toBeVisible();
  await expect(page.getByRole("button", { name: "Antwort sprechen" })).toHaveCount(0);
});

test("Footer zeigt Version und Zeitstempel der veröffentlichten Fassung", async ({ page }) => {
  await page.route("**/version.js", r => r.fulfill({ contentType: "text/javascript", body: 'export const VERSION = "1.2.3"; export const BUILT = "2026-12-31T16:05:00Z";' }));
  await open(page, "#lernen");
  await expect(page.locator("#version")).toHaveText("Version 1.2.3 · 31.12.2026, 17:05");
});

test("Footer zeigt lokal die Entwicklungsversion", async ({ page }) => {
  await open(page, "#lernen");
  await expect(page.locator("#version")).toHaveText("Version dev");
});
