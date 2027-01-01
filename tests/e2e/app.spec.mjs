import { expect, FAKE, open, test } from "./helpers.js";
import { BASIS } from "../../src/words.js";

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
  await expect(page.locator("nav")).toBeVisible();
  await page.getByRole("button", { name: "Einstellungen" }).click();
  await expect(page.getByRole("dialog", { name: "Einstellungen" })).toContainText("Angemeldet als bvb@example.com");
  await page.getByRole("button", { name: "Abmelden" }).click();
  await expect(page.getByRole("heading", { name: "Anmelden" })).toBeVisible();
  await page.getByRole("button", { name: "Einstellungen" }).click();
  await expect(page.getByRole("dialog", { name: "Einstellungen" })).not.toContainText("Angemeldet");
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
  const sheet = page.getByRole("dialog", { name: "Vokabel ändern" });
  await sheet.getByLabel("Deutsch").fill("der Hund");
  await sheet.getByLabel("Spanisch").fill("el perro");
  await sheet.getByRole("button", { name: "Ändern" }).click();
  await expect(sheet.locator("#e-err")).toContainText("steht schon in deiner Liste");
  await sheet.getByLabel("Spanisch").fill("la manzana");
  await sheet.getByLabel("Deutsch").fill("der Apfel, die Äpfel");
  await sheet.getByRole("button", { name: "Ändern" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("button", { name: /der Apfel, die Äpfel/ })).toBeVisible();
  await page.getByRole("button", { name: /la manzana/ }).click();
  await sheet.getByRole("button", { name: "Abbrechen" }).click();
  await expect(sheet).toBeHidden();
  page.once("dialog", d => d.accept());
  await page.getByRole("button", { name: /la manzana/ }).click();
  await sheet.getByRole("button", { name: "Löschen" }).click();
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
  await page.getByRole("button", { name: "Einstellungen" }).click();
  const sw = page.getByRole("switch", { name: "Dunkelmodus" });
  await expect(sw).toHaveAttribute("aria-checked", "false");
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(await bg()).toBe("rgb(242, 242, 247)");
  await sw.click();
  await expect(sw).toHaveAttribute("aria-checked", "true");
  expect(await bg()).toBe("rgb(0, 0, 0)");
  await page.reload();
  await page.getByRole("button", { name: "Einstellungen" }).click();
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
  const tabs = page.getByRole("navigation", { name: "Bereiche" });
  for (const name of ["Test", "Vokabeln", "Nachschlagen", "Statistik", "Lernen"]) {
    await tabs.getByRole("link", { name }).click();
    await expect(tabs.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
  await tabs.getByRole("link", { name: "Nachschlagen" }).click();
  const seg = page.getByRole("navigation", { name: "Nachschlagen" });
  for (const name of ["Zahlen", "Zeiten", "Verben"]) {
    await seg.getByRole("link", { name }).click();
    await expect(seg.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
    await expect(tabs.getByRole("link", { name: "Nachschlagen" })).toHaveAttribute("aria-current", "page");
  }
  expect(errors).toEqual([]);
});

// Spracherkennung nachgebildet: liefert beim Start die Varianten aus window.__heard
const fakeSpeech = heard => {
  window.__heard = heard;
  // wie im Browser: nach abort() kommt kein Ergebnis mehr; window.__srDelay verzögert das Ergebnis
  window.webkitSpeechRecognition = window.SpeechRecognition = class {
    start() {
      window.__srLang = this.lang; window.__srRunning = (window.__srRunning || 0) + 1;
      this.t = setTimeout(() => {
        if (window.__heard === "no-speech") { this.onerror?.({ error: "no-speech" }); }
        else { const r = window.__heard.map(t => ({ transcript: t })); this.onresult?.({ results: [r] }); }
        this.end();
      }, window.__srDelay ?? 50);
    }
    end() { if (this.ended) return; this.ended = true; window.__srRunning--; this.onend?.(); }
    stop() { this.end(); }
    abort() { clearTimeout(this.t); this.onerror?.({ error: "aborted" }); this.end(); }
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

/* ---------- Funktionen aus Version 1.1 ---------- */

test("Test: anderes Wort mit gleicher deutscher Bedeutung zählt als richtig", async ({ page }) => {
  await open(page, "#test", { words: [["la novia", "die Freundin (Partnerin)"], ["la amiga", "die Freundin"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  const de = await page.locator(".de.big").textContent();
  await page.getByLabel("Auf Spanisch").fill(de.includes("Partnerin") ? "la amiga" : "la novia");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.locator(".verdict")).toContainText("Auch richtig");
  await expect(page.locator(".verdict")).toContainText("Gesucht war");
});

test("Test nach Thema: nur Wörter des gewählten Themas", async ({ page }) => {
  await open(page, "#test", { words: [["el perro", "der Hund", null, null, "Tiere"], ["el gato", "die Katze", null, null, "Tiere"], ["la casa", "das Haus", null, null, "Wohnen"]] });
  await page.getByLabel("Thema").selectOption("Tiere");
  await expect(page.locator(".card p.sub").first()).toContainText("2 Wörter");
  await page.getByRole("button", { name: "Test starten" }).click();
  for (let i = 0; i < 2; i++) {
    await expect(page.locator(".de.big")).toHaveText(/der Hund|die Katze/);
    await page.getByRole("button", { name: "Prüfen" }).click();
    await page.getByRole("button", { name: /Weiter|Ergebnis ansehen/ }).click();
  }
  await expect(page.locator(".word")).toHaveText("0 von 2");
});

test("Startpaket: fehlende Wörter nachträglich übernehmen", async ({ page }) => {
  await open(page, "#vokabeln", { words: BASIS.slice(0, -3).map(r => r.slice(0, 4)) });
  await page.getByRole("button", { name: "3 neue Wörter aus dem Startpaket übernehmen" }).click();
  await expect(page.locator("#toast")).toHaveText("3 Wörter übernommen");
  await expect(page.locator("#list li")).toHaveCount(BASIS.length);
  await expect(page.getByRole("button", { name: /aus dem Startpaket übernehmen/ })).toHaveCount(0);
});

test("Mehrere Vokabeln auf einmal: Fehler zeigen, Dubletten überspringen", async ({ page }) => {
  await open(page, "#vokabeln", { words: [["el perro", "der Hund"]] });
  await page.getByText("Mehrere auf einmal einfügen").click();
  const box = page.getByLabel("Vokabeln, eine pro Zeile");
  await box.fill("la manzana; der Apfel\nnur spanisch");
  await page.getByRole("button", { name: "Übernehmen", exact: true }).click();
  await expect(page.locator("#bulk-err")).toContainText("Zeile 2");
  expect(await page.evaluate(() => __db.words.length)).toBe(1);
  await box.fill("la manzana; der Apfel; Como una manzana.; Ich esse einen Apfel.; Essen\nel perro; der Hund\nel queso\tder Käse");
  await page.getByRole("button", { name: "Übernehmen", exact: true }).click();
  await expect(page.locator("#toast")).toHaveText("2 Vokabeln übernommen, 1 war schon da");
  expect(await page.evaluate(() => __db.words.find(w => w.es === "la manzana").topic)).toBe("Essen");
});

test("Vokabel mit Thema anlegen; Liste zeigt und durchsucht das Thema", async ({ page }) => {
  await open(page, "#vokabeln");
  await page.getByLabel("Spanisch").fill("el queso");
  await page.getByLabel("Deutsch").fill("der Käse");
  await page.getByLabel("Thema (optional)").fill("Essen");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.getByRole("button", { name: /el queso.*Essen/ })).toBeVisible();
  await page.getByRole("searchbox").fill("essen");
  await expect(page.locator("#list li")).toHaveCount(1);
});

test("Sicherung: Vokabeln als CSV herunterladen", async ({ page }) => {
  await open(page, "#vokabeln", { words: [["la casa", "das Haus", "Mi casa; tu casa.", "Mein Haus."]] });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Vokabeln als CSV" }).click()]);
  expect(dl.suggestedFilename()).toMatch(/^vokabeln-\d{4}-\d{2}-\d{2}\.csv$/);
  const text = await (await dl.createReadStream()).toArray().then(c => Buffer.concat(c).toString("utf8"));
  expect(text.startsWith("\ufeffSpanisch;Deutsch;")).toBe(true);
  expect(text).toContain('la casa;das Haus;"Mi casa; tu casa.";Mein Haus.');
  await expect(page.getByRole("button", { name: "Testergebnisse als CSV" })).toBeDisabled();
});

test("Tagesziel und Serie: gestern gelernt, heute eine Karte bewertet", async ({ page }) => {
  const d = new Date(); d.setDate(d.getDate() - 1);
  const yesterday = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  await open(page, "#lernen", { words: WORDS, activity: [{ day: yesterday, cards: 25 }] });
  await expect(page.locator(".goal")).toContainText("1 Tag in Folge");
  await expect(page.locator(".goal")).toContainText("Tagesziel: 0 von 20");
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await page.getByRole("button", { name: /^Gut/ }).click();
  await expect(page.locator(".goal")).toContainText("2 Tage in Folge");
  await expect(page.locator(".goal")).toContainText("Tagesziel: 1 von 20");
  expect(await page.evaluate(() => __db.activity.at(-1).cards)).toBe(1);
});

test("Lernen: Aussprache üben mit Spracherkennung", async ({ page }) => {
  await page.addInitScript(fakeSpeech, ["la casa"]);
  await open(page, "#lernen", { words: WORDS });
  await page.getByRole("button", { name: "Aussprache üben" }).click();
  await expect(page.locator("#heard")).toContainText("Gut ausgesprochen");
  await page.evaluate(() => { window.__heard = ["la cosa"]; });
  await page.getByRole("button", { name: "Aussprache üben" }).click();
  await expect(page.locator("#heard")).toContainText("Versuch es noch einmal");
});

test("Verben: Perfekt mit unregelmäßigem Partizip, Futur mit ir a", async ({ page }) => {
  await open(page, "#verben");
  await page.getByRole("button", { name: "Perfekt", exact: true }).click();
  await page.getByRole("searchbox").fill("hacer");
  await page.locator("details.verb summary").first().click();
  await expect(page.locator("details.verb[open] mark").first()).toHaveText("he hecho");
  await page.getByRole("button", { name: "Futur (ir a)" }).click();
  await page.getByRole("searchbox").fill("comer");
  await page.locator("details.verb summary").first().click();
  await expect(page.locator("details.verb[open] td").first()).toHaveText("voy a comer");
});

test("Verbtest: 10 Fragen, Ergebnis, zurück", async ({ page }) => {
  await open(page, "#verben");
  await page.getByRole("button", { name: /Verbtest starten/ }).click();
  for (let i = 0; i < 10; i++) {
    await page.getByRole("button", { name: "Prüfen" }).click(); // leer = falsch
    await expect(page.locator(".verdict")).toContainText("Leider falsch");
    await page.getByRole("button", { name: /Weiter|Ergebnis ansehen/ }).click();
  }
  await expect(page.locator(".word")).toHaveText("0 von 10");
  await page.getByRole("button", { name: "Zurück zu den Verben" }).click();
  await expect(page.locator("details.verb")).toHaveCount(50);
});

test("Offline: App startet ohne Netz aus dem Speicher des Service Workers", async ({ browser }) => {
  const ctx = await browser.newContext({ serviceWorkers: "allow", baseURL: "http://127.0.0.1:8813" });
  const page = await ctx.newPage();
  await ctx.route("**/db.js", r => r.fulfill({ contentType: "text/javascript", body: FAKE }));
  await page.addInitScript(() => { window.__fake = { email: "lerner@example.com", words: [["la casa", "das Haus"]] }; });
  await page.goto("/#lernen");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await expect.poll(() => page.evaluate(async () => (await caches.open("espanol").then(c => c.keys())).length)).toBeGreaterThan(5);
  await ctx.setOffline(true);
  await page.reload();
  await expect(page.locator(".word")).toHaveText("la casa");
  await expect(page.locator("#net")).toBeVisible();
  await ctx.close();
});

/* ---------- Bedienung aus Version 1.2 ---------- */

// Karte mit der Maus wischen (Pointer Events wie am Handy)
// slow: langsam ziehen (ohne Schwung), sonst wirft auch ein kurzer Zug die Karte
async function swipe(page, dx, slow = false) {
  const b = await page.locator("#card").boundingBox();
  const y = b.y + 40, x = b.x + b.width / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  for (let i = 1; i <= 8; i++) { await page.mouse.move(x + dx * i / 8, y); if (slow) await page.waitForTimeout(40); }
  await page.mouse.up();
}

test("Lernkarte: antippen deckt auf, nach rechts wischen = Gut, nach links = Nochmal, kurz zurück = nichts", async ({ page }) => {
  await open(page, "#lernen", { words: WORDS });
  await page.locator("#card .word").click();
  await expect(page.locator("#card .de")).toHaveText("das Haus");
  await swipe(page, 40, true); // zu kurz und langsam: federt zurück
  await expect(page.locator("#card .de")).toHaveText("das Haus");
  expect(await page.evaluate(() => __db.words[0].interval)).toBe(0);
  await swipe(page, 300);
  await expect(page.locator(".word")).toHaveText("el perro");
  expect(await page.evaluate(() => __db.words[0].interval)).toBe(1);
  await page.locator("#card .word").click();
  await swipe(page, -300);
  await expect(page.locator(".word")).toHaveText("la sandía");
  expect(await page.evaluate(() => __db.words[1].interval)).toBe(0);
});

test("Bewertung rückgängig: Lernstand und Tagesziel wie vorher, Karte wieder vorn", async ({ page }) => {
  await open(page, "#lernen", { words: WORDS });
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await page.getByRole("button", { name: /^Leicht/ }).click();
  await expect(page.locator(".word")).toHaveText("el perro");
  await expect(page.locator(".goal")).toContainText("1 von 20");
  await page.locator("#toast").getByRole("button", { name: "Rückgängig" }).click();
  await expect(page.locator(".word")).toHaveText("la casa");
  await expect(page.locator(".goal")).toContainText("0 von 20");
  expect(await page.evaluate(() => [__db.words[0].interval, __db.words[0].due, __db.activity.at(-1).cards])).toEqual([0, null, 0]);
});

test("Sonderzeichen-Leiste setzt an der Cursorposition ein; richtig geht automatisch weiter", async ({ page }) => {
  await open(page, "#test", { words: [["el niño", "das Kind"], ["la mañana", "der Morgen"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  const inp = page.getByLabel("Auf Spanisch");
  const de = await page.locator(".de.big").textContent();
  const [a, b] = de === "das Kind" ? ["el ni", "o"] : ["la ma", "ana"];
  await inp.fill(a + b);
  await inp.evaluate((el, n) => el.setSelectionRange(n, n), a.length);
  await page.getByRole("group", { name: "Sonderzeichen" }).getByRole("button", { name: "ñ" }).click();
  await expect(inp).toHaveValue(a + "ñ" + b);
  await expect(inp).toBeFocused();
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.locator(".verdict")).toContainText("Richtig");
  await expect(page.getByText("Frage 2 von 2")).toBeVisible({ timeout: 3000 }); // ohne Klick auf Weiter
});

test("Einstellungen: Lernrichtung, Tagesziel, neue Wörter, automatisch weiter; bleiben nach dem Neuladen", async ({ page }) => {
  await open(page, "#lernen", { words: WORDS });
  await page.getByRole("button", { name: "Einstellungen" }).click();
  const sheet = page.getByRole("dialog", { name: "Einstellungen" });
  await sheet.getByLabel("Tagesziel (Karten)").fill("5");
  await sheet.getByLabel("Neue Wörter pro Tag").fill("1");
  await sheet.getByLabel("Lernkarte zeigt zuerst").selectOption("de");
  await sheet.getByLabel(/automatisch weiter/).uncheck();
  await sheet.getByRole("button", { name: "Fertig" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.locator(".word")).toHaveText("das Haus");
  await expect(page.locator(".goal")).toContainText("0 von 5");
  await expect(page.locator("#stats")).toContainText("1 neu");
  await page.reload();
  await expect(page.locator(".word")).toHaveText("das Haus");
  await page.locator("#card").click();
  await expect(page.locator("#card .de")).toHaveText("la casa");
  // automatisch weiter ist aus: nach richtiger Antwort bleibt die Frage stehen
  await page.goto("/#test");
  await page.getByRole("button", { name: "Test starten" }).click();
  const de = await page.locator(".de.big").textContent();
  await page.getByLabel("Auf Spanisch").fill({ "das Haus": "casa", "der Hund": "perro", "die Wassermelone": "sandía" }[de]);
  await page.getByRole("button", { name: "Prüfen" }).click();
  await page.waitForTimeout(1600);
  await expect(page.getByText(/Frage 1 von/)).toBeVisible();
});

test("Vibration bei richtig und falsch, abschaltbar", async ({ page }) => {
  await page.addInitScript(() => { window.__vib = []; navigator.vibrate = p => { window.__vib.push(p); return true; }; });
  await open(page, "#test", { words: [["la casa", "das Haus"], ["el perro", "der Hund"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Prüfen" }).click();
  expect(await page.evaluate(() => window.__vib)).toEqual([[40, 60, 40]]);
  await page.getByRole("button", { name: "Einstellungen" }).click();
  await page.getByLabel(/vibrieren/).uncheck();
  await page.getByRole("button", { name: "Fertig" }).click();
  await page.reload();
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.locator(".verdict")).toBeVisible();
  expect(await page.evaluate(() => window.__vib)).toEqual([]);
});

/* ---------- Design aus Version 1.3 ---------- */

test("Lernkarte: Fortschritt im Stapel und Thema auf der Karte", async ({ page }) => {
  await open(page, "#lernen", { words: [["la casa", "das Haus", null, null, "Wohnen & Stadt"], ["el perro", "der Hund"], ["el gato", "die Katze"]] });
  await expect(page.locator(".stack")).toContainText("Karte 1 von 3");
  await expect(page.locator("#card .pill")).toContainText("Wohnen & Stadt");
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await page.getByRole("button", { name: /^Gut/ }).click();
  await expect(page.locator(".stack")).toContainText("Karte 2 von 3");
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await page.getByRole("button", { name: /^Nochmal/ }).click(); // kommt wieder: zählt nicht als erledigt
  await expect(page.locator(".stack")).toContainText("Karte 2 von 3");
  await page.locator("#toast").getByRole("button", { name: "Rückgängig" }).click();
  await expect(page.locator(".stack")).toContainText("Karte 2 von 3");
});

test("Vokabeln: Themen-Chips filtern die Liste, zusammen mit der Suche", async ({ page }) => {
  await open(page, "#vokabeln", { words: [["el pan", "das Brot", null, null, "Essen & Trinken"], ["la sopa", "die Suppe", null, null, "Essen & Trinken"], ["la casa", "das Haus", null, null, "Wohnen & Stadt"], ["hola", "hallo"]] });
  const chips = page.getByRole("group", { name: "Nach Thema filtern" });
  await expect(chips.getByRole("button")).toHaveCount(3);
  await chips.getByRole("button", { name: /Essen & Trinken/ }).click();
  await expect(page.locator("#list li")).toHaveCount(2);
  await expect(chips.getByRole("button", { name: /Essen & Trinken/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("searchbox").fill("sopa");
  await expect(page.locator("#list li")).toHaveCount(1);
  await page.getByRole("searchbox").fill("");
  await chips.getByRole("button", { name: /^Alle/ }).click();
  await expect(page.locator("#list li")).toHaveCount(4);
  await expect(page.locator("#list .pill").first()).toBeVisible();
});

test("Testergebnis: Ring mit Prozent, Jubel nur bei 100 %", async ({ page }) => {
  await open(page, "#test", { words: [["la casa", "das Haus"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByLabel("Auf Spanisch").fill("casa");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await page.getByRole("button", { name: "Ergebnis ansehen" }).click();
  await expect(page.locator(".ring")).toContainText("100 %");
  await expect(page.locator(".confetti i")).toHaveCount(18);
  await page.getByRole("button", { name: "Neuer Test" }).click();
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Prüfen" }).click();
  await page.getByRole("button", { name: "Ergebnis ansehen" }).click();
  await expect(page.locator(".ring")).toContainText("0 %");
  await expect(page.locator(".confetti")).toHaveCount(0);
});

test("Statistik: Kacheln, Lernkalender, Kurve mit Fadenkreuz, Themen", async ({ page }) => {
  const d = k => { const x = new Date(); x.setDate(x.getDate() - k); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
  await open(page, "#statistik", {
    words: [["la casa", "das Haus", null, null, "Wohnen & Stadt", { due: d(-3), learned_on: d(10), interval: 30 }],
      ["el perro", "der Hund", null, null, "Familie & Leute", { due: d(-3), learned_on: d(0), interval: 1 }], ["el gato", "die Katze", null, null, "Familie & Leute"]],
    activity: [{ day: d(1), cards: 25 }, { day: d(0), cards: 5 }],
  });
  await expect(page.locator(".tile").nth(0)).toContainText("2 Tage in Folge");
  await expect(page.locator(".tile").nth(1)).toContainText("2 gelernt");
  await expect(page.locator(".tile").nth(2)).toContainText("1 sicher");
  expect(await page.locator("#cal i").count()).toBeGreaterThanOrEqual(120);
  await expect(page.locator("#cal i.today")).toHaveClass(/l1/);
  await page.locator("#cal i.today").click();
  await expect(page.locator("#cal-read")).toContainText("5 Karten");
  const box = await page.locator("#growth").boundingBox();
  await page.locator("#growth").click({ position: { x: box.width - 14, y: box.height / 2 } }); // Antippen setzt das Fadenkreuz
  await expect(page.locator("#growth-read")).toContainText("2 Wörter");
  await expect(page.locator("#cross")).not.toHaveAttribute("hidden");
  await expect(page.locator("#dot")).toBeVisible();
  await page.getByText("Als Tabelle").click();
  await expect(page.locator(".table tbody tr").last()).toContainText("2");
  await expect(page.locator(".topicbars li").first()).toContainText("Wohnen & Stadt");
  await expect(page.locator(".topicbars li").first()).toContainText("1/1");
});

/* ---------- Nachschlagen: Zahlen und Zeiten (Version 1.4) ---------- */

// Fester Zufall für die Quiz-Fragen: Math.random liefert der Reihe nach diese Werte
// erst nach dem Laden setzen: Bibliotheken (vendor/supabase.js) ziehen beim Start selbst Zufallszahlen
const fixRandom = (page, vals) => page.evaluate(v => { let i = 0; Math.random = () => v[i++ % v.length]; }, vals);

test("Zahlen: 0–100 mit Wort, Markierung, Vorlesen, Hinweise mit Ausnahmen", async ({ page }) => {
  await page.addInitScript(() => { window.__said = []; speechSynthesis.speak = u => window.__said.push(u.text); });
  await open(page, "#zahlen");
  await expect(page.locator(".numgrid .num")).toHaveCount(101);
  await expect(page.locator(".numgrid .num").nth(47)).toContainText("cuarenta y siete");
  await expect(page.locator(".numgrid .num").nth(100)).toContainText("cien");
  await expect(page.locator(".numgrid .num").nth(22)).toHaveClass(/special/);
  await expect(page.locator(".numgrid .num").nth(47)).not.toHaveClass(/special/);
  await page.locator(".numgrid .num").nth(16).click();
  expect(await page.evaluate(() => window.__said.at(-1))).toBe("dieciséis");
  await expect(page.locator(".rules")).toContainText("Ausnahme");
  await expect(page.locator(".rules")).toContainText("veintiún años");
  await expect(page.getByRole("button", { name: "primero" })).toBeVisible();
});

test("Zahlentest: 10 Fragen, richtig und falsch, zurück zu den Zahlen", async ({ page }) => {
  await open(page, "#zahlen");
  await fixRandom(page, [0.47]); // immer 47
  await page.getByRole("button", { name: /Zahlentest starten/ }).click();
  await expect(page.locator(".de.big")).toHaveText("47");
  await page.getByLabel("Als Wort auf Spanisch").fill("cuarenta y siete");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.locator(".verdict")).toContainText("Richtig");
  await page.getByRole("button", { name: "Weiter" }).click();
  for (let i = 1; i < 10; i++) {
    await page.getByRole("button", { name: "Prüfen" }).click();
    await expect(page.locator(".verdict")).toContainText("cuarenta y siete");
    await page.getByRole("button", { name: /Weiter|Ergebnis ansehen/ }).click();
  }
  await expect(page.locator(".word")).toHaveText("1 von 10");
  await expect(page.locator(".ring")).toContainText("10 %");
  await page.getByRole("button", { name: "Neuer Zahlentest" }).click();
  await expect(page.getByText("Zahlentest · Frage 1 von 10")).toBeVisible();
  await page.getByRole("button", { name: "Zahlentest beenden" }).click();
  await expect(page.locator(".numgrid .num")).toHaveCount(101);
});

test("Ein laufendes Quiz gehört zu seiner Ansicht: Wechsel beendet es", async ({ page }) => {
  await open(page, "#zahlen");
  await page.getByRole("button", { name: /Zahlentest starten/ }).click();
  await expect(page.getByText(/Zahlentest · Frage 1/)).toBeVisible();
  await page.goto("/#zeiten");
  await expect(page.getByRole("heading", { name: "Wochentage" })).toBeVisible();
  await page.goto("/#zahlen");
  await expect(page.locator(".numgrid .num")).toHaveCount(101);
});

test("Zeiten: Wochentage, Monate, Jahreszeiten, Tageszeiten, Uhrzeit, Datum mit Hinweisen", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-31T14:32:00+01:00")) // mit Zeitzone: der Testbrowser läuft auf Europe/Berlin, GitHub auf UTC;
  await open(page, "#zeiten");
  await expect(page.locator("#tage tbody tr")).toHaveCount(7);
  await expect(page.locator("#monate tbody tr")).toHaveCount(12);
  await expect(page.locator("#jahreszeiten tbody tr")).toHaveCount(4);
  await expect(page.locator("#tageszeiten")).toContainText("mañana por la mañana");
  await expect(page.locator(".today")).toHaveText("Hoy es jueves, treinta y uno de diciembre de 2026.");
  await expect(page.locator("#uhrzeit")).toContainText("Jetzt: Son las dos y media.");
  await expect(page.locator("#uhrzeit")).toContainText("es la una");
  await expect(page.locator("#uhrzeit")).toContainText("son las ocho menos cuarto");
  await expect(page.locator("#tage .hints")).toContainText("los sábados");
  await expect(page.locator("#datum")).toContainText("el primero");
});

test("Zeitentest: Uhrzeit mit und ohne „son las“, Datum, Ergebnis", async ({ page }) => {
  // Fragenart Uhrzeit (0.72), Stunde 14 (0.58), Minute 30 (0.55); danach immer gleich
  await open(page, "#zeiten");
  await fixRandom(page, [0.72, 0.58, 0.55]);
  await page.getByRole("button", { name: /Zeitentest starten/ }).click();
  await expect(page.locator(".de.big")).toHaveText("14:30 Uhr");
  await page.getByLabel("Auf Spanisch").fill("las dos y media");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.locator(".verdict")).toContainText("Richtig: son las dos y media");
  await page.getByRole("button", { name: "Weiter" }).click();
  await page.getByLabel("Auf Spanisch").fill("Son las dos y media.");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await expect(page.locator(".verdict")).toContainText("Richtig");
  await page.getByRole("button", { name: "Zeitentest beenden" }).click();
  await expect(page.getByRole("heading", { name: "Uhrzeit" })).toBeVisible();
});

/* ---------- Fehlerfälle und Randfälle (aus dem Abdeckungsbericht) ---------- */

const FAIL = "Das hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal.";

test("Lernen: fertig für heute, dann 10 weitere neue Wörter", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("settings", JSON.stringify({ newPerDay: 1 })));
  const tomorrow = (() => { const x = new Date(); x.setDate(x.getDate() + 1); return x.toISOString().slice(0, 10); })();
  await open(page, "#lernen", { words: [["la casa", "das Haus"], ["el perro", "der Hund"], ["el gato", "die Katze", null, null, null, { due: tomorrow, interval: 1, learned_on: "2026-01-01" }]] });
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await page.getByRole("button", { name: /^Gut/ }).click();
  await expect(page.locator(".word")).toHaveText("¡Hecho!");
  await expect(page.locator("main")).toContainText("Morgen sind 2 Wörter fällig");
  await page.getByRole("button", { name: "10 weitere neue Wörter" }).click();
  await expect(page.locator(".word")).toHaveText("el perro");
});

test("Speichern scheitert: Meldung, nichts geht verloren, zweiter Versuch klappt", async ({ page }) => {
  await open(page, "#lernen", { words: WORDS });
  // Bewertung
  await page.getByRole("button", { name: "Antwort zeigen" }).click();
  await page.evaluate(() => { window.__fail = "error"; });
  await page.getByRole("button", { name: /^Gut/ }).click();
  await expect(page.locator("#toast")).toHaveText(FAIL);
  await expect(page.locator(".word")).toHaveText("la casa"); // Antwort bleibt aufgedeckt
  await page.getByRole("button", { name: /^Gut/ }).click();
  await expect(page.locator(".word")).toHaveText("el perro");
  // Neue Vokabel, ohne Netz
  await page.getByRole("navigation", { name: "Bereiche" }).getByRole("link", { name: "Vokabeln" }).click();
  await page.getByLabel("Spanisch").fill("el queso");
  await page.getByLabel("Deutsch").fill("der Käse");
  await page.evaluate(() => { window.__fail = "offline"; });
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.locator("#toast")).toHaveText("Dafür brauchst du eine Verbindung zum Internet.");
  await expect(page.getByLabel("Spanisch")).toHaveValue("el queso");
  await page.getByRole("button", { name: "Speichern", exact: true }).click();
  await expect(page.locator("#toast")).toHaveText("Gespeichert: el queso");
  // Ändern und Löschen im Blatt
  await page.getByRole("button", { name: /el queso/ }).click();
  const sheet = page.getByRole("dialog", { name: "Vokabel ändern" });
  await sheet.getByLabel("Deutsch").fill("der Käse (Lebensmittel)");
  await page.evaluate(() => { window.__fail = "error"; });
  await sheet.getByRole("button", { name: "Ändern" }).click();
  await expect(page.locator("#toast")).toHaveText(FAIL);
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Ändern" })).toBeEnabled();
  page.once("dialog", d => d.accept());
  await page.evaluate(() => { window.__fail = "error"; });
  await sheet.getByRole("button", { name: "Löschen" }).click();
  await expect(page.locator("#toast")).toHaveText(FAIL);
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Abbrechen" }).click();
  // Sammeleingabe
  await page.getByText("Mehrere auf einmal einfügen").click();
  await page.getByLabel("Vokabeln, eine pro Zeile").fill("la leche; die Milch");
  await page.evaluate(() => { window.__fail = "error"; });
  await page.getByRole("button", { name: "Übernehmen", exact: true }).click();
  await expect(page.locator("#toast")).toHaveText(FAIL);
  await expect(page.getByRole("button", { name: "Übernehmen", exact: true })).toBeEnabled();
});

test("Testergebnis speichern scheitert: Antworten bleiben, erneut versuchen", async ({ page }) => {
  await open(page, "#test", { words: [["la casa", "das Haus"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByLabel("Auf Spanisch").fill("casa");
  await page.getByRole("button", { name: "Prüfen" }).click();
  await page.evaluate(() => { window.__fail = "error"; });
  await page.getByRole("button", { name: "Ergebnis ansehen" }).click();
  await expect(page.locator("#toast")).toHaveText(FAIL);
  await page.getByRole("button", { name: "Ergebnis ansehen" }).click();
  await expect(page.locator(".word")).toHaveText("1 von 1");
  expect(await page.evaluate(() => __db.tests.length)).toBe(1);
});

test("Blatt am Griff nach unten ziehen: kurz = bleibt, weit = schließt", async ({ page }) => {
  await open(page, "#vokabeln", { words: WORDS });
  await page.getByRole("button", { name: /la casa/ }).click();
  const sheet = page.getByRole("dialog", { name: "Vokabel ändern" });
  const drag = async (dy, steps, pause) => {
    await expect.poll(() => page.evaluate(() => document.querySelector("#sheet").getAnimations().length)).toBe(0); // erst greifen, wenn das Blatt ruhig steht
    const g = await sheet.locator(".grab").boundingBox();
    if (!g || !g.height) return false;
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2 + dy * i / steps); if (pause) await page.waitForTimeout(pause); }
    await page.mouse.up();
    return true;
  };
  if (!(await drag(-40, 4, 30))) return; // Desktop: Dialog ohne Griff
  if (!(await drag(30, 6, 40))) return;
  await expect(sheet).toBeVisible();
  await drag(500, 8, 0);
  await expect(sheet).toBeHidden();
});

test("Vokabeln nicht erreichbar: verständliche Meldung statt leerer Seite", async ({ page }) => {
  await open(page, "#lernen", { failLoad: true });
  await expect(page.locator("main")).toContainText("Deine Vokabeln sind gerade nicht erreichbar");
});

test("Offline gestartet: Hinweis; wieder online: gespeicherte Änderungen werden übertragen", async ({ page, context }) => {
  await open(page, "#lernen", { words: WORDS, offline: true });
  await expect(page.locator("#toast")).toContainText("Offline: Du lernst mit dem gespeicherten Stand");
  await context.setOffline(true);
  await expect(page.locator("#net")).toBeVisible();
  await page.evaluate(() => { window.__pending = 2; });
  await context.setOffline(false);
  await expect(page.locator("#toast")).toHaveText("2 Änderungen übertragen");
  await expect(page.locator("#net")).toBeHidden();
});

test("Sonderzeichen in Vokabeln werden als Text gezeigt, nicht als HTML", async ({ page }) => {
  const evil = `<img src=x onerror="window.__xss=1">`;
  await open(page, "#vokabeln", { words: [[evil, `"Tom" & 'Jerry'`, "<b>fett</b>", null, "<i>Thema</i>"]] });
  await expect(page.getByRole("button", { name: /Tom/ })).toContainText(evil);
  await expect(page.getByRole("button", { name: /Tom/ })).toContainText(`"Tom" & 'Jerry'`);
  await expect(page.locator("#list img")).toHaveCount(0);
  await page.goto("/#lernen");
  await expect(page.locator(".word")).toHaveText(evil);
  await expect(page.locator(".ex")).toHaveText("<b>fett</b>");
  expect(await page.evaluate(() => window.__xss)).toBeUndefined();
});

test("Startpaket übernehmen scheitert: Meldung, Knopf wieder aktiv", async ({ page }) => {
  await open(page, "#vokabeln", { words: [["hola", "hallo"]] });
  const more = page.getByRole("button", { name: /aus dem Startpaket übernehmen/ });
  await page.evaluate(() => { window.__fail = "error"; });
  await more.click();
  await expect(page.locator("#toast")).toHaveText("Das hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal.");
  await expect(more).toBeEnabled();
});

test("Spracherkennung: wer nach dem Mikrofon doch tippt, wird nicht automatisch geprüft", async ({ page }) => {
  await page.addInitScript(fakeSpeech, ["la casa"]);
  await page.addInitScript(() => { window.__srDelay = 800; });
  await open(page, "#test", { words: [["la casa", "das Haus"], ["el perro", "der Hund"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Antwort sprechen" }).click();
  expect(await page.evaluate(() => window.__srRunning)).toBe(1);
  await page.getByLabel(/Auf Spanisch/).pressSequentially("la c");
  expect(await page.evaluate(() => window.__srRunning)).toBe(0); // Tippen beendet das Zuhören
  await page.waitForTimeout(1000);
  await expect(page.locator(".verdict")).toHaveCount(0);
  await expect(page.getByLabel(/Auf Spanisch/)).toHaveValue("la c");
});

test("Spracherkennung: ein verspätetes Ergebnis landet nicht in der nächsten Frage", async ({ page }) => {
  await page.addInitScript(fakeSpeech, ["la casa"]);
  await page.addInitScript(() => { window.__srDelay = 800; });
  await open(page, "#test", { words: [["la casa", "das Haus"], ["el perro", "der Hund"]] });
  await page.getByRole("button", { name: "Test starten" }).click();
  await page.getByRole("button", { name: "Antwort sprechen" }).click();
  await page.getByRole("button", { name: "Prüfen" }).click(); // leer geprüft, Erkennung läuft noch
  await page.getByRole("button", { name: "Weiter" }).click();
  await expect(page.getByText("Frage 2 von 2")).toBeVisible();
  expect(await page.evaluate(() => window.__srRunning)).toBe(0);
  await page.waitForTimeout(1000);
  await expect(page.locator(".verdict")).toHaveCount(0); // Frage 2 ist nicht von selbst geprüft
});

test("Sicherheit: CSP blockiert fremde und eingeschleuste Skripte, die App selbst verletzt sie nicht", async ({ page }) => {
  const violations = [];
  await page.exposeFunction("__csp", v => violations.push(v));
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation", e => window.__csp(`${e.violatedDirective} ${e.blockedURI}`)));
  await open(page, "#lernen");
  for (const h of ["#test", "#vokabeln", "#verben", "#zahlen", "#zeiten", "#statistik"]) { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(150); }
  expect(violations).toEqual([]);
  expect(await page.evaluate(() => typeof window.supabase?.createClient)).toBe("function"); // selbst ausgeliefert
  const ran = await page.evaluate(async () => {
    window.__ran = [];
    const inline = document.createElement("script"); inline.textContent = "window.__ran.push('inline')"; document.body.append(inline);
    const ext = document.createElement("script"); ext.src = "https://example.com/x.js"; document.body.append(ext);
    let sent = "nein"; try { await fetch("https://example.com/"); sent = "ja"; } catch { /* blockiert */ }
    await new Promise(r => setTimeout(r, 200));
    return { ran: window.__ran, sent };
  });
  expect(ran).toEqual({ ran: [], sent: "nein" });
  expect(violations.some(v => v.startsWith("script-src"))).toBe(true);
  expect(violations.some(v => v.startsWith("connect-src"))).toBe(true);
});
