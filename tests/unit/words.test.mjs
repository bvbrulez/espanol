import { test } from "node:test";
import assert from "node:assert/strict";
import { BASIS } from "../../src/words.js";
import { checkAnswer } from "../../src/srs.js";

test("Startpaket: fünf ausgefüllte Felder (mit Thema), keine Doppelten, ohne Leerzeichen am Rand", () => {
  assert.ok(BASIS.length > 0);
  for (const row of BASIS) {
    assert.equal(row.length, 5, row[0]);
    for (const f of row) assert.ok(typeof f === "string" && f && f === f.trim(), `${row[0]}: Feld leer oder mit Leerzeichen`);
  }
  assert.equal(new Set(BASIS.map(r => r[0])).size, BASIS.length);
});

test("Startpaket: jedes Wort ist mit sich selbst als Antwort richtig (ohne Hinweis)", () => {
  for (const [es] of BASIS) assert.deepEqual(checkAnswer(es, es), { ok: true, accent: false }, es);
});
