// Zugriff auf Supabase. Wer was darf, regeln die Zugriffsregeln in supabase/migrations.
// Offline: Wörter, Tests und Aktivität liegen zusätzlich im Gerät (localStorage); Bewertungen, Tests und
// Aktivität ohne Verbindung kommen in die Warteschlange (outbox.js) und werden später gesendet.
import { SUPABASE_KEY, SUPABASE_URL } from "./config.js";
import { createOutbox } from "./outbox.js";

// Bibliothek liegt selbst ausgeliefert in vendor/supabase.js (index.html lädt sie vor app.js)
export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const outbox = createOutbox(localStorage);

const run = async q => { const { data, error } = await q; if (error) throw error; return data; };
const COLS = "id,es,de,ex,exde,topic,source,interval,ease,due,learned_on,created_at";

/** Fehler, weil das Netz fehlt (nicht: Rechte, ungültige Daten)? */
export const isOffline = e => !navigator.onLine || /failed to fetch|networkerror|load failed|network request failed/i.test(String(e?.message ?? e));
export class OfflineError extends Error { constructor() { super("offline"); } }

const cache = {
  get: k => { try { return JSON.parse(localStorage.getItem("cache:" + k)); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem("cache:" + k, JSON.stringify(v)); } catch { /* Speicher voll: dann eben ohne */ } },
};
/** Aktuellen Stand fürs Offline-Öffnen merken (die App ruft das beim Verlassen der Seite auf). */
export const remember = (words, tests, activity) => { cache.set("words", words); cache.set("tests", tests); cache.set("activity", activity); };
export const hasCache = () => !!cache.get("words");

/** offline: true, sobald etwas aus dem Gerätespeicher statt aus Supabase geladen wurde. */
export const status = { offline: false };

// Lesen: online frisch und merken; offline der gemerkte Stand plus noch nicht gesendete Änderungen
async function load(key, fetchAll, applyPending) {
  try { const data = await fetchAll(); cache.set(key, data); return data; }
  catch (e) {
    const data = cache.get(key);
    if (!isOffline(e) || !data) throw e;
    status.offline = true;
    return applyPending(data);
  }
}

export const loadWords = () => load("words", async () => {
  const all = [];
  for (let from = 0; ; from += 1000) {
    const page = await run(sb.from("words").select(COLS).order("id").range(from, from + 999));
    all.push(...page);
    if (page.length < 1000) return all;
  }
}, words => {
  const upd = new Map(outbox.list().filter(o => o.kind === "update").map(o => [o.id, o.fields]));
  return words.map(w => upd.has(w.id) ? { ...w, ...upd.get(w.id) } : w);
});
export const loadTests = () => load("tests", () => run(sb.from("tests").select("id,at,answers").order("at")),
  tests => [...tests, ...outbox.list().filter(o => o.kind === "test").map(({ answers, at }) => ({ answers, at }))]);
export const loadActivity = () => load("activity", () => run(sb.from("activity").select("day,cards").order("day")),
  act => { const m = new Map(act.map(a => [a.day, a.cards])); for (const o of outbox.list()) if (o.kind === "activity") m.set(o.day, Math.max(m.get(o.day) || 0, o.cards)); return [...m].map(([day, cards]) => ({ day, cards })); });

// Schreiben, das offline warten darf: bei Netzfehler in die Warteschlange, Ergebnis sofort zurück
async function orQueue(op, send, result) {
  try { return await send(op); }
  catch (e) { if (!isOffline(e)) throw e; outbox.push(op); return result; }
}
const SEND = {
  update: op => run(sb.from("words").update(op.fields).eq("id", op.id).select(COLS).single()),
  test: op => run(sb.from("tests").insert({ answers: op.answers, at: op.at }).select("id,at,answers").single()),
  activity: op => run(sb.from("activity").upsert({ day: op.day, cards: op.cards }, { onConflict: "user_id,day" })),
};
export const updateWord = (id, fields) => orQueue({ kind: "update", id, fields }, SEND.update, { id, ...fields });
export const addTest = answers => { const at = new Date().toISOString(); return orQueue({ kind: "test", answers, at }, SEND.test, { answers, at }); };
export const saveActivity = (day, cards) => orQueue({ kind: "activity", day, cards }, SEND.activity, null);

// Neue oder gelöschte Wörter brauchen die Datenbank (sie vergibt die ids)
const online = async q => { try { return await run(q); } catch (e) { throw isOffline(e) ? new OfflineError() : e; } };
export const addWords = rows => online(sb.from("words").insert(rows).select(COLS));
export const deleteWord = id => online(sb.from("words").delete().eq("id", id));

/** Wartende Änderungen senden. Liefert die Zahl gesendeter Einträge; offline bleibt der Rest liegen. */
export async function sync() {
  try {
    return await outbox.flush(async op => {
      try { await SEND[op.kind](op); }
      catch (e) { if (isOffline(e)) throw e; console.error("Änderung abgelehnt und verworfen:", op, e); } // sonst blockiert sie alles Weitere
    });
  } catch (e) { if (isOffline(e)) return 0; throw e; }
}
export const pending = () => outbox.list().length;
