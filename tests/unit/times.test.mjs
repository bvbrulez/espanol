import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAnswer } from "../../src/srs.js";
import { clockText, dateText, DAYS, DAYTIMES, MONTHS, RELATIVE, SEASONS, TIME_HINTS, timeQuestion } from "../../src/times.js";

test("Uhrzeit: y bis halb, menos danach, la una als Ausnahme", () => {
  const want = [[3, 0, "son las tres"], [15, 0, "son las tres"], [1, 0, "es la una"], [13, 30, "es la una y media"], [14, 15, "son las dos y cuarto"],
    [14, 20, "son las dos y veinte"], [14, 25, "son las dos y veinticinco"], [14, 35, "son las tres menos veinticinco"], [14, 45, "son las tres menos cuarto"],
    [12, 45, "es la una menos cuarto"], [0, 0, "son las doce"], [0, 50, "es la una menos diez"], [23, 55, "son las doce menos cinco"], [12, 5, "son las doce y cinco"]];
  for (const [h, m, t] of want) assert.equal(clockText(h, m), t, `${h}:${m}`);
  for (const [h, m] of [[24, 0], [-1, 0], [3, 60], [3.5, 0]]) assert.throws(() => clockText(h, m), RangeError);
});

test("Datum: el … de … de …, der Erste als uno", () => {
  assert.equal(dateText(31, 12, 2026), "el treinta y uno de diciembre de 2026");
  assert.equal(dateText(1, 5), "el uno de mayo");
  assert.equal(dateText(21, 3), "el veintiuno de marzo");
});

test("Listen sind vollständig", () => {
  assert.equal(DAYS.length, 7); assert.equal(MONTHS.length, 12); assert.equal(SEASONS.length, 4);
  assert.ok(DAYTIMES.length >= 4 && RELATIVE.length >= 5);
  for (const k of ["days", "months", "seasons", "daytimes", "clock", "date"]) assert.ok(TIME_HINTS[k].length, k);
});

test("Zeitentest: jede Fragenart, Antwort mit und ohne „son las“", () => {
  const seq = vals => { let i = 0; return () => vals[i++ % vals.length]; };
  const kinds = new Set();
  for (let k = 0; k < 7; k++) {
    const q = timeQuestion(seq([k / 7 + 0.01, 0.3, 0.6, 0.2]));
    kinds.add(q.kind);
    assert.ok(checkAnswer(q.show || q.answer, q.answer).ok, q.kind);
  }
  assert.deepEqual([...kinds].sort(), ["clock", "date", "day", "daytime", "month", "season"]);
  const c = timeQuestion(seq([0.72, 0.6, 0.5])); // Uhrzeit
  assert.equal(c.kind, "clock");
  assert.ok(checkAnswer(c.show, c.answer).ok);
  assert.ok(checkAnswer(c.show.replace(/^(es|son) /, ""), c.answer).ok);
  const d = timeQuestion(seq([0.99, 0, 0])); // Datum, der 1. Januar
  assert.equal(d.prompt, "1. Januar");
  assert.ok(checkAnswer("el primero de enero", d.answer).ok && checkAnswer("el uno de enero", d.answer).ok);
});
