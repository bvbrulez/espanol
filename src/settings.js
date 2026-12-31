// Einstellungen pro Gerät (localStorage). Unbekannte oder ungültige Werte fallen auf den Standard zurück.
export const DEFAULTS = {
  goal: 20,          // Tagesziel: bewertete Karten
  newPerDay: 10,     // neue Wörter pro Tag beim Lernen
  direction: "es",   // Lernkarte zeigt zuerst: "es" Spanisch, "de" Deutsch
  rate: 0.9,         // Sprechtempo der Sprachausgabe
  voice: "es-ES",    // Spanien oder Lateinamerika, auch für die Spracherkennung
  autoNext: true,    // Test: bei richtiger Antwort von selbst weiter
  vibrate: true,     // kurze Vibration bei richtig/falsch (nur wo das Gerät es kann)
};
export const VOICES = { "es-ES": "Spanien", "es-MX": "Lateinamerika (Mexiko)" };

const clamp = (v, lo, hi, d) => Number.isFinite(+v) && v !== "" && v !== null ? Math.min(hi, Math.max(lo, +v)) : d;

/** Werte prüfen und begrenzen; was fehlt oder nicht passt, kommt aus DEFAULTS. */
export function clean(s = {}) {
  return {
    goal: Math.round(clamp(s.goal, 1, 500, DEFAULTS.goal)),
    newPerDay: Math.round(clamp(s.newPerDay, 0, 100, DEFAULTS.newPerDay)),
    direction: s.direction === "de" ? "de" : "es",
    rate: Math.round(clamp(s.rate, 0.5, 1.5, DEFAULTS.rate) * 10) / 10,
    voice: s.voice in VOICES ? s.voice : DEFAULTS.voice,
    autoNext: typeof s.autoNext === "boolean" ? s.autoNext : DEFAULTS.autoNext,
    vibrate: typeof s.vibrate === "boolean" ? s.vibrate : DEFAULTS.vibrate,
  };
}

export function loadSettings(storage) {
  try { return clean(JSON.parse(storage.getItem("settings") || "{}")); } catch { return clean(); }
}
export const saveSettings = (storage, s) => { const c = clean(s); storage.setItem("settings", JSON.stringify(c)); return c; };
