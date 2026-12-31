// Ersetzt db.js in den Browser-Tests: gleiche Schnittstelle, Daten nur im Speicher.
// Anmeldung bleibt über einen Reload erhalten (sessionStorage), Daten nicht.
// Vorgaben per page.addInitScript: window.__fake = { email, words: [[es, de, ex, exde]], tests: [...] }
const cfg = globalThis.__fake || {};
const listeners = [];
const session = () => { const email = sessionStorage.getItem("fakeSession") ?? cfg.email; return email ? { user: { email } } : null; };
let id = 1;
// Wort: [es, de, ex, exde, topic] und optional als 6. Feld ein Lernstand, z. B. { due, learned_on, interval }
const words = (cfg.words || []).map(([es, de, ex = null, exde = null, topic = null, state = {}]) => ({ id: id++, es, de, ex, exde, topic, source: "eigene", interval: 0, ease: 2.5, due: null, learned_on: null, created_at: new Date().toISOString(), ...state }));
const tests = cfg.tests || [];
const activity = cfg.activity || [];
globalThis.__db = { words, tests, activity }; // für Prüfungen im Test

export const sb = {
  auth: {
    getSession: async () => ({ data: { session: session() } }),
    onAuthStateChange: cb => listeners.push(cb),
    signInWithPassword: async ({ email, password }) => {
      if (password !== "richtig") return { error: { status: 400 } };
      sessionStorage.setItem("fakeSession", email); listeners.forEach(cb => cb("SIGNED_IN")); return {};
    },
    signOut: async () => { sessionStorage.setItem("fakeSession", ""); listeners.forEach(cb => cb("SIGNED_OUT")); },
  },
};
export const loadWords = async () => [...words]; // Kopie wie bei Supabase: die App ergänzt ihre Liste selbst
export const loadTests = async () => [...tests];
export const addWords = async rows => { const out = rows.map(r => ({ id: id++, interval: 0, ease: 2.5, due: null, learned_on: null, created_at: new Date().toISOString(), source: "eigene", ...r })); words.push(...out); return out; };
export const updateWord = async (wid, row) => Object.assign(words.find(w => w.id === wid), row);
export const deleteWord = async wid => { words.splice(words.findIndex(w => w.id === wid), 1); };
export const loadActivity = async () => [...activity];
export const saveActivity = async (day, cards) => { const a = activity.find(x => x.day === day); if (a) a.cards = cards; else activity.push({ day, cards }); };
export const status = { offline: false };
export class OfflineError extends Error {}
export const sync = async () => 0;
export const remember = () => {};
export const hasCache = () => false;
export const addTest = async answers => { const t = { at: new Date().toISOString(), answers }; tests.push(t); return t; };
