import { test } from "node:test";
import assert from "node:assert/strict";
import { NUMBER_HINTS, numberNote, numberQuestion, numberWord, ORDINALS } from "../../src/numbers.js";

test("Zahlen: Stichproben über alle Bereiche", () => {
  const want = { 0: "cero", 1: "uno", 15: "quince", 16: "dieciséis", 19: "diecinueve", 20: "veinte", 21: "veintiuno", 22: "veintidós",
    23: "veintitrés", 26: "veintiséis", 29: "veintinueve", 30: "treinta", 31: "treinta y uno", 45: "cuarenta y cinco", 77: "setenta y siete", 90: "noventa", 99: "noventa y nueve", 100: "cien" };
  for (const [n, w] of Object.entries(want)) assert.equal(numberWord(Number(n)), w, n);
});

test("Zahlen: alle 101 verschieden, ab 31 mit y außer bei vollen Zehnern", () => {
  const all = Array.from({ length: 101 }, (_, n) => numberWord(n));
  assert.equal(new Set(all).size, 101);
  for (let n = 31; n < 100; n++) assert.equal(all[n].includes(" y "), n % 10 !== 0, n);
  for (let n = 21; n < 30; n++) assert.ok(all[n].startsWith("veinti") && !all[n].includes(" "), n);
});

test("Zahlen: außerhalb 0–100 oder keine ganze Zahl ist ein Fehler", () => {
  for (const n of [-1, 101, 2.5, NaN, "5"]) assert.throws(() => numberWord(n), RangeError);
});

test("Zahlen: Markierungen, Ordnungszahlen, Hinweise", () => {
  assert.equal(numberNote(7), "eigenes Wort");
  assert.equal(numberNote(17), "dieci- + Einer");
  assert.equal(numberNote(22), "zusammen, mit Akzent");
  assert.equal(numberNote(24), "zusammen geschrieben");
  assert.equal(numberNote(20), "");
  assert.equal(numberNote(55), "");
  assert.equal(numberNote(100), "cien");
  assert.equal(ORDINALS.length, 10);
  assert.ok(NUMBER_HINTS.every(([t, x]) => t && x));
});

test("Zahlentest: Frage passt zur Antwort, auch an den Rändern", () => {
  assert.deepEqual(numberQuestion(() => 0), { prompt: "0", sub: "als Wort", answer: "cero", say: "cero" });
  assert.equal(numberQuestion(() => 0.9999).answer, "cien");
  assert.equal(numberQuestion(() => 0.5).prompt, "50");
});
