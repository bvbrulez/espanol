import { test } from "node:test";
import assert from "node:assert/strict";
import { regular, VERBS } from "../verbs.js";
import { BASIS } from "../words.js";

test("Regelmäßige Formen der drei Muster", () => {
  assert.deepEqual(regular("hablar"), ["hablo", "hablas", "habla", "hablamos", "habláis", "hablan"]);
  assert.deepEqual(regular("comer"), ["como", "comes", "come", "comemos", "coméis", "comen"]);
  assert.deepEqual(regular("vivir"), ["vivo", "vives", "vive", "vivimos", "vivís", "viven"]);
});

test("Verbliste: 50 Verben, je 6 Formen, unregelmäßige weichen wirklich ab", () => {
  assert.equal(VERBS.length, 50);
  assert.equal(new Set(VERBS.map(v => v.inf)).size, 50);
  for (const v of VERBS) {
    assert.equal(v.forms.length, 6, v.inf);
    if (v.irregular) assert.notDeepEqual(v.forms, regular(v.inf), `${v.inf} ist doch regelmäßig`);
  }
  // Jedes Verb steht auch im Startpaket (dort kommt der Beispielsatz her)
  const inBasis = new Set(BASIS.map(r => r[0]));
  for (const v of VERBS) assert.ok(inBasis.has(v.inf), v.inf);
});
