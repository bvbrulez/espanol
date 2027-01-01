import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// src/vendor/supabase.js muss Byte für Byte die Datei aus dem npm-Paket sein (Version und Prüfsumme in package-lock.json).
test("vendor/supabase.js entspricht dem npm-Paket", () => {
  const read = p => readFileSync(new URL(p, import.meta.url));
  assert.ok(read("../../src/vendor/supabase.js").equals(read("../../node_modules/@supabase/supabase-js/dist/umd/supabase.js")),
    "Neu kopieren: cp node_modules/@supabase/supabase-js/dist/umd/supabase.js src/vendor/");
});
