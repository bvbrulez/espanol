// Lernlogik ohne DOM und ohne Datenbank, damit sie sich mit Node testen lässt.

/** Datum in Ortszeit als "JJJJ-MM-TT", plus n Tage. */
export function day(n = 0, from = new Date()) {
  const d = new Date(from); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Wiederholung im wachsenden Abstand (vereinfachtes SM-2).
 * w: { interval, ease } der Karte (neu: interval 0). g: 0 Nochmal, 1 Schwer, 2 Gut, 3 Leicht.
 * interval 0 heißt: heute noch einmal.
 */
export function next(w, g) {
  const i = w?.interval ?? 0, e = w?.ease ?? 2.5;
  if (g === 0) return { interval: 0, ease: Math.max(1.3, e - 0.2) };
  if (g === 1) return { interval: Math.max(1, Math.round(i * 1.2)), ease: Math.max(1.3, e - 0.15) };
  if (g === 2) return { interval: i === 0 ? 1 : i === 1 ? 3 : Math.round(i * e), ease: e };
  return { interval: i === 0 ? 3 : Math.round(Math.max(i, 1) * e * 1.3), ease: e + 0.15 };
}

const ARTICLE = /^(el|la|los|las|un|una|unos|unas) /;
const norm = s => String(s ?? "").toLowerCase().replace(/[¿?¡!.,;:"„“]/g, " ").replace(/\s+/g, " ").trim().replace(ARTICLE, "");
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/**
 * Eingetippte Antwort prüfen. Groß/klein, Satzzeichen und der Artikel zählen nicht.
 * Mehrere richtige Antworten stehen in expected durch Komma getrennt ("el niño, la niña").
 * Liefert { ok, accent }: accent = richtig bis auf Akzente oder ñ.
 */
export function checkAnswer(given, expected) {
  const g = norm(given);
  if (!g) return { ok: false, accent: false };
  const options = String(expected).split(",").map(norm).filter(Boolean);
  if (options.includes(g)) return { ok: true, accent: false };
  if (options.some(o => plain(o) === plain(g))) return { ok: true, accent: true };
  return { ok: false, accent: false };
}

/** Gesprochene Antwort: aus den Varianten der Spracherkennung die erste richtige, sonst die wahrscheinlichste. */
export function pickHeard(alternatives, expected) {
  const alts = alternatives.map(a => String(a).trim()).filter(Boolean);
  return alts.find(a => checkAnswer(a, expected).ok) ?? alts[0] ?? "";
}

/** Testergebnisse je Wort aus allen Tests: { tested, wrong, lastOk }. tests: älteste zuerst. */
export function wordStats(tests) {
  const by = new Map();
  for (const t of tests) for (const a of t.answers) {
    const s = by.get(a.word_id) || { tested: 0, wrong: 0, lastOk: null };
    s.tested++; if (!a.ok) s.wrong++; s.lastOk = a.ok;
    by.set(a.word_id, s);
  }
  return by;
}

/**
 * 15 Wörter für einen Test: zuerst die schwächsten (zuletzt falsch, oft falsch, nie getestet),
 * dazu 3 zufällige zur Kontrolle. rnd ist für Tests austauschbar.
 */
export function pickTest(words, tests, n = 15, rnd = Math.random) {
  const st = wordStats(tests);
  const weakness = w => {
    const s = st.get(w.id);
    if (!s) return 1;                                  // nie getestet
    return (s.lastOk === false ? 2 : 0) + s.wrong / s.tested;
  };
  const ranked = words.map(w => ({ w, k: weakness(w) + rnd() * 0.01 })).sort((a, b) => b.k - a.k).map(x => x.w);
  const weak = ranked.slice(0, Math.max(0, n - 3));
  const rest = ranked.slice(weak.length).sort(() => rnd() - 0.5);
  return [...weak, ...rest.slice(0, n - weak.length)].sort(() => rnd() - 0.5);
}
