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

/** Gesprochene Antwort: aus den Varianten der Spracherkennung die erste richtige, sonst die wahrscheinlichste.
 * expected: die richtige Lösung oder eine Prüffunktion (Antwort → richtig?). */
export function pickHeard(alternatives, expected) {
  const ok = typeof expected === "function" ? expected : a => checkAnswer(a, expected).ok;
  const alts = alternatives.map(a => String(a).trim()).filter(Boolean);
  return alts.find(ok) ?? alts[0] ?? "";
}

// Deutsche Bedeutungen eines Eintrags: "die Freundin (Partnerin)" → ["die freundin"]; Komma/Semikolon trennt.
const meanings = de => String(de ?? "").toLowerCase().replace(/\([^)]*\)/g, "").split(/[,;]/).map(s => s.replace(/\s+/g, " ").trim()).filter(Boolean);
export const sameMeaning = (a, b) => { const m = new Set(meanings(a)); return meanings(b).some(x => m.has(x)); };

/**
 * Antwort im Vokabeltest prüfen. Richtig ist das gefragte Wort, aber auch jedes andere eigene Wort
 * mit derselben deutschen Bedeutung (gefragt "die Freundin": la amiga oder la novia).
 * Liefert { ok, accent, other }: other = das andere Wort, wenn die Antwort darüber richtig war.
 */
export function checkTest(given, word, words) {
  const r = checkAnswer(given, word.es);
  if (r.ok) return { ...r, other: null };
  for (const o of words) {
    if (o === word || !sameMeaning(o.de, word.de)) continue;
    const ro = checkAnswer(given, o.es);
    if (ro.ok) return { ...ro, other: o.es };
  }
  return { ...r, other: null };
}

/** Mehrere Vokabeln aus Text: eine pro Zeile, Felder mit ";" oder Tab getrennt (Spanisch; Deutsch; Beispiel; Übersetzung; Thema). */
export function parseBulk(text) {
  const rows = [], errors = [];
  String(text ?? "").split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const [es, de, ex, exde, topic] = line.split(/\t|;/).map(s => s.replace(/\s+/g, " ").trim());
    if (!es || !de || es.length > 120 || de.length > 200) errors.push(i + 1);
    else rows.push({ es, de, ex: ex || null, exde: exde || null, topic: topic || null });
  });
  return { rows, errors };
}

/** Tage in Folge mit Lernaktivität bis heute; hat man heute noch nichts gemacht, zählt die Serie bis gestern. days: Set von "JJJJ-MM-TT". */
export function streak(days, today = day()) {
  const base = new Date(today + "T12:00:00");
  let k = days.has(today) ? 0 : 1, n = 0;
  while (days.has(day(-k, base))) { n++; k++; }
  return n;
}

/** CSV für Excel (Semikolon, Anführungszeichen nur wo nötig). rows: Array von Arrays. */
export const toCsv = rows => rows.map(r => r.map(v => {
  const s = String(v ?? "");
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}).join(";")).join("\r\n") + "\r\n";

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
