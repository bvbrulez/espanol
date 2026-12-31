import { test } from "node:test";
import assert from "node:assert/strict";
import { createOutbox } from "../../src/outbox.js";

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test("Warteschlange: fasst Änderungen am selben Wort und Tag zusammen", () => {
  const o = createOutbox(memory());
  o.push({ kind: "update", id: 1, fields: { interval: 1, due: "2027-01-01" } });
  o.push({ kind: "update", id: 1, fields: { interval: 3 } });
  o.push({ kind: "update", id: 2, fields: { interval: 0 } });
  o.push({ kind: "activity", day: "2026-12-31", cards: 4 });
  o.push({ kind: "activity", day: "2026-12-31", cards: 6 });
  o.push({ kind: "test", answers: [], at: "x" });
  assert.deepEqual(o.list(), [
    { kind: "update", id: 1, fields: { interval: 3, due: "2027-01-01" } },
    { kind: "update", id: 2, fields: { interval: 0 } },
    { kind: "activity", day: "2026-12-31", cards: 6 },
    { kind: "test", answers: [], at: "x" },
  ]);
});

test("Warteschlange: sendet der Reihe nach, behält bei Fehler den Rest", async () => {
  const o = createOutbox(memory());
  for (const id of [1, 2, 3]) o.push({ kind: "update", id, fields: {} });
  const sent = [];
  await assert.rejects(o.flush(async op => { if (op.id === 3) throw new Error("offline"); sent.push(op.id); }));
  assert.deepEqual(sent, [1, 2]);
  assert.deepEqual(o.list().map(x => x.id), [3]);
  assert.equal(await o.flush(async () => {}), 1);
  assert.deepEqual(o.list(), []);
});

test("Warteschlange: kaputter Speicherinhalt gilt als leer", () => {
  const s = memory(); s.setItem("outbox", "{kaputt");
  assert.deepEqual(createOutbox(s).list(), []);
});
