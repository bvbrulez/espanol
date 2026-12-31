import { test } from "node:test";
import assert from "node:assert/strict";
import { clean, DEFAULTS, loadSettings, saveSettings } from "../../src/settings.js";

const memory = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };

test("Einstellungen: Standard, wenn nichts oder Unsinn gespeichert ist", () => {
  assert.deepEqual(clean(), DEFAULTS);
  const s = memory(); s.setItem("settings", "{kaputt");
  assert.deepEqual(loadSettings(s), DEFAULTS);
  assert.deepEqual(clean({ goal: "abc", direction: "fr", voice: "en-US", autoNext: "ja", rate: null }), DEFAULTS);
});

test("Einstellungen: Grenzen und Rundung", () => {
  const c = clean({ goal: 0, newPerDay: 250, rate: 3, direction: "de", voice: "es-MX", autoNext: false, vibrate: false });
  assert.deepEqual(c, { goal: 1, newPerDay: 100, direction: "de", rate: 1.5, voice: "es-MX", autoNext: false, vibrate: false });
  assert.equal(clean({ goal: "25" }).goal, 25);           // aus Formularfeldern kommen Texte
  assert.equal(clean({ rate: 0.84 }).rate, 0.8);
  assert.equal(clean({ newPerDay: 0 }).newPerDay, 0);       // 0 ist erlaubt: nur wiederholen
});

test("Einstellungen: speichern und wieder laden", () => {
  const s = memory();
  saveSettings(s, { goal: 30, direction: "de" });
  assert.deepEqual(loadSettings(s), { ...DEFAULTS, goal: 30, direction: "de" });
});
