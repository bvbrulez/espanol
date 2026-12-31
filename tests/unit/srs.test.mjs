import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswer, checkTest, day, next, parseBulk, pickHeard, pickTest, sameMeaning, streak, toCsv, wordStats } from "../../src/srs.js";

test("Abstände: Gut 1 → 3 → 8 Tage, Nochmal heute, Faktor nie unter 1,3", () => {
  assert.equal(next(undefined, 2).interval, 1);
  assert.equal(next({ interval: 1, ease: 2.5 }, 2).interval, 3);
  assert.equal(next({ interval: 3, ease: 2.5 }, 2).interval, 8);
  assert.deepEqual(next({ interval: 8, ease: 1.3 }, 0), { interval: 0, ease: 1.3 });
  assert.equal(next({ interval: 3, ease: 2.5 }, 1).interval, 4);
  assert.equal(next(undefined, 3).interval, 3);
});

test("Datum in Ortszeit über den Monatswechsel", () => {
  assert.equal(day(1, new Date(2027, 0, 31, 23, 30)), "2027-02-01");
});

test("Antworten: Artikel, Groß/klein und Satzzeichen egal, Akzente als Hinweis", () => {
  assert.deepEqual(checkAnswer("casa", "la casa"), { ok: true, accent: false });
  assert.deepEqual(checkAnswer("La Casa ", "la casa"), { ok: true, accent: false });
  assert.deepEqual(checkAnswer("que", "¿qué?"), { ok: true, accent: true });
  assert.deepEqual(checkAnswer("nino", "el niño, la niña"), { ok: true, accent: true });
  assert.deepEqual(checkAnswer("la niña", "el niño, la niña"), { ok: true, accent: false });
  assert.deepEqual(checkAnswer("perro", "la casa"), { ok: false, accent: false });
  assert.deepEqual(checkAnswer("", "la casa"), { ok: false, accent: false });
  assert.deepEqual(checkAnswer("por favor", "por favor"), { ok: true, accent: false });
});

test("Testauswahl: zuletzt falsche und nie getestete zuerst, 15 Stück, keine doppelt", () => {
  const words = Array.from({ length: 40 }, (_, i) => ({ id: i }));
  const tests = [{ answers: words.slice(0, 30).map(w => ({ word_id: w.id, ok: w.id !== 5 })) }];
  const picked = pickTest(words, tests);
  assert.equal(picked.length, 15);
  assert.equal(new Set(picked).size, 15);
  assert.ok(picked.includes(words[5]));
  for (const id of [30, 31, 32, 33, 34, 35, 36, 37, 38, 39]) assert.ok(picked.includes(words[id]), `nie getestet: ${id}`);
  assert.equal(pickTest(words.slice(0, 4), []).length, 4);
  assert.deepEqual(wordStats(tests).get(5), { tested: 1, wrong: 1, lastOk: false });
});

test("Abstände: Schwer wächst langsam, Leicht schnell, Faktor bleibt in Grenzen", () => {
  assert.deepEqual(next({ interval: 10, ease: 2.5 }, 1), { interval: 12, ease: 2.35 });
  assert.equal(next({ interval: 0, ease: 2.5 }, 1).interval, 1);           // Schwer nie unter 1 Tag
  assert.equal(next({ interval: 0, ease: 1.3 }, 1).ease, 1.3);             // Faktor nie unter 1,3
  assert.deepEqual(next({ interval: 3, ease: 2.5 }, 3), { interval: 10, ease: 2.65 });
  assert.equal(next({ interval: 3, ease: 2.5 }, 0).interval, 0);           // Nochmal setzt zurück
});

test("Datum: heute, über den Jahreswechsel und rückwärts", () => {
  const silvester = new Date(2026, 11, 31, 22, 0);
  assert.equal(day(0, silvester), "2026-12-31");
  assert.equal(day(1, silvester), "2027-01-01");
  assert.equal(day(-1, new Date(2027, 2, 1, 9)), "2027-02-28");
});

test("Antworten: Leerzeichen, unbestimmte Artikel, Mehrzahl-Artikel, ñ", () => {
  assert.deepEqual(checkAnswer("  traje   de baño ", "el traje de baño"), { ok: true, accent: false });
  assert.deepEqual(checkAnswer("unos libros", "los libros"), { ok: true, accent: false });
  assert.deepEqual(checkAnswer("traje de bano", "el traje de baño"), { ok: true, accent: true });
  assert.deepEqual(checkAnswer("sandia", "la sandía"), { ok: true, accent: true });
  assert.deepEqual(checkAnswer("la", "la casa"), { ok: false, accent: false });   // nur Artikel ist falsch
  assert.deepEqual(checkAnswer(null, "la casa"), { ok: false, accent: false });
  assert.deepEqual(checkAnswer("casas", "la casa"), { ok: false, accent: false });
});

test("Statistik je Wort: zählt über alle Tests, letzter Stand zählt", () => {
  const st = wordStats([
    { answers: [{ word_id: 1, ok: false }, { word_id: 2, ok: true }] },
    { answers: [{ word_id: 1, ok: true }] },
  ]);
  assert.deepEqual(st.get(1), { tested: 2, wrong: 1, lastOk: true });
  assert.deepEqual(st.get(2), { tested: 1, wrong: 0, lastOk: true });
  assert.equal(wordStats([]).size, 0);
});

test("Testauswahl: zuletzt falsch schlägt nie getestet, gut gekonnte nur als Stichprobe", () => {
  const words = Array.from({ length: 30 }, (_, i) => ({ id: i }));
  // 0–19 getestet: 0–4 zuletzt falsch, Rest richtig; 20–29 nie getestet
  const tests = [{ answers: words.slice(0, 20).map(w => ({ word_id: w.id, ok: w.id > 4 })) }];
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ids = pickTest(words, tests, 15, rnd).map(w => w.id);
  for (const id of [0, 1, 2, 3, 4]) assert.ok(ids.includes(id), `zuletzt falsch: ${id}`);
  // 12 Plätze nach Schwäche: 5 zuletzt falsche + 7 nie getestete; 3 Stichproben zufällig aus dem Rest
  assert.ok(ids.filter(id => id >= 20).length >= 7);
  assert.ok(ids.filter(id => id >= 5 && id < 20).length <= 3);
  assert.deepEqual(pickTest([], []), []);
});

test("Gesprochene Antwort: richtige Variante gewinnt, sonst die wahrscheinlichste", () => {
  assert.equal(pickHeard(["la manzanas", "la manzana"], "la manzana"), "la manzana");
  assert.equal(pickHeard([" Hola ", "ola"], "hola"), "Hola");
  assert.equal(pickHeard(["el gato", "el pato"], "el perro"), "el gato");
  assert.equal(pickHeard(["", "  "], "el perro"), "");
  assert.equal(pickHeard([], "el perro"), "");
});

test("Gleiche Bedeutung: Klammern und Groß/klein egal, eine gemeinsame Bedeutung reicht", () => {
  assert.ok(sameMeaning("die Freundin", "die Freundin (Partnerin)"));
  assert.ok(sameMeaning("also, nun (am Satzanfang)", "also, nun, tja"));
  assert.ok(sameMeaning("allein; nur", "nur"));
  assert.ok(!sameMeaning("der Hund", "die Katze"));
  assert.ok(!sameMeaning("", ""));
});

test("Vokabeltest: anderes Wort mit gleicher Bedeutung zählt mit Hinweis", () => {
  const novia = { es: "la novia", de: "die Freundin (Partnerin)" }, amiga = { es: "la amiga", de: "die Freundin" }, perro = { es: "el perro", de: "der Hund" };
  const words = [novia, amiga, perro];
  assert.deepEqual(checkTest("novia", novia, words), { ok: true, accent: false, other: null });
  assert.deepEqual(checkTest("la amiga", novia, words), { ok: true, accent: false, other: "la amiga" });
  assert.deepEqual(checkTest("el perro", novia, words), { ok: false, accent: false, other: null });
  assert.equal(pickHeard(["la amiga"], a => checkTest(a, novia, words).ok), "la amiga");
});

test("Sammeleingabe: Semikolon oder Tab, leere Zeilen egal, fehlende Pflichtfelder gemeldet", () => {
  const { rows, errors } = parseBulk("la manzana; der Apfel\n\nel queso\tder Käse\tMe gusta el queso.\tIch mag Käse.\tEssen\nnur spanisch\n ; der Leere");
  assert.deepEqual(rows, [
    { es: "la manzana", de: "der Apfel", ex: null, exde: null, topic: null },
    { es: "el queso", de: "der Käse", ex: "Me gusta el queso.", exde: "Ich mag Käse.", topic: "Essen" },
  ]);
  assert.deepEqual(errors, [4, 5]);
  assert.deepEqual(parseBulk(""), { rows: [], errors: [] });
});

test("Tagesserie: zählt rückwärts, heute ohne Aktivität bricht die Serie nicht", () => {
  const d = new Set(["2026-12-29", "2026-12-30", "2026-12-31"]);
  assert.equal(streak(d, "2026-12-31"), 3);
  assert.equal(streak(d, "2027-01-01"), 3);  // heute noch nichts gelernt
  assert.equal(streak(d, "2027-01-02"), 0);  // gestern ausgelassen
  assert.equal(streak(new Set(["2027-03-01", "2027-02-28"]), "2027-03-01"), 2); // Monatswechsel
});

test("CSV: Semikolon, Anführungszeichen und Zeilenumbrüche maskiert", () => {
  assert.equal(toCsv([["es", "de"], ["la casa", "das Haus"]]), "es;de\r\nla casa;das Haus\r\n");
  assert.equal(toCsv([['sag "hola"', "a;b", null, 3]]), '"sag ""hola""";"a;b";;3\r\n');
});

test("Randfälle: fehlende Bedeutung und fehlender Text", async () => {
  const { sameMeaning, parseBulk } = await import("../../src/srs.js");
  assert.equal(sameMeaning(null, "der Hund"), false);
  assert.equal(sameMeaning(undefined, undefined), false);
  assert.deepEqual(parseBulk(null), { rows: [], errors: [] });
  assert.deepEqual(parseBulk(undefined), { rows: [], errors: [] });
});
