import { test } from "node:test";
import assert from "node:assert/strict";
import { conjugate, participle, regular, verbQuestion, VERBS } from "../../src/verbs.js";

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
    assert.equal(v.ex?.length, 2, `${v.inf}: Beispielsatz fehlt`);
  }
});

test("Perfekt: haber + Partizip, unregelmäßige Partizipien", () => {
  const v = inf => VERBS.find(x => x.inf === inf);
  assert.deepEqual(conjugate(v("hablar"), "perfekt"), ["he hablado", "has hablado", "ha hablado", "hemos hablado", "habéis hablado", "han hablado"]);
  assert.equal(participle("comer"), "comido");
  assert.equal(participle("vivir"), "vivido");
  assert.equal(participle("hacer"), "hecho");
  assert.equal(participle("leer"), "leído");
  assert.equal(conjugate(v("volver"), "perfekt")[2], "ha vuelto");
  assert.equal(conjugate(v("ser"), "praesens")[0], "soy");
});

test("Futur mit ir a + Infinitiv", () => {
  assert.deepEqual(conjugate(VERBS.find(x => x.inf === "comer"), "futur"), ["voy a comer", "vas a comer", "va a comer", "vamos a comer", "vais a comer", "van a comer"]);
});

test("Verbtest-Frage: gültige Person, Zeit und passende Lösung", () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 50; i++) {
    const q = verbQuestion(["praesens", "perfekt"], rnd);
    assert.ok(q.p >= 0 && q.p < 6);
    assert.ok(["praesens", "perfekt"].includes(q.tense));
    assert.equal(q.answer, conjugate(VERBS.find(v => v.inf === q.inf), q.tense)[q.p]);
  }
});
