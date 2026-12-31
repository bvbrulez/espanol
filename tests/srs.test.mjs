import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswer, day, next, pickTest, wordStats } from "../srs.js";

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
