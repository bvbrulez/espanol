// Ersetzt db.js in den Browser-Tests: gleiche Schnittstelle, Daten nur im Speicher.
// Anmeldung bleibt über einen Reload erhalten (sessionStorage), Daten nicht.
// Vorgaben per page.addInitScript: window.__fake = { email, words: [[es, de, ex, exde]], tests: [...] }
const cfg = globalThis.__fake || {};
const listeners = [];
const session = () => { const email = sessionStorage.getItem("fakeSession") ?? cfg.email; return email ? { user: { email } } : null; };
let id = 1;
const words = (cfg.words || []).map(([es, de, ex = null, exde = null]) => ({ id: id++, es, de, ex, exde, source: "eigene", interval: 0, ease: 2.5, due: null, learned_on: null, created_at: new Date().toISOString() }));
const tests = cfg.tests || [];
globalThis.__db = { words, tests }; // für Prüfungen im Test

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
export const addTest = async answers => { const t = { at: new Date().toISOString(), answers }; tests.push(t); return t; };
