# Español – Hinweise für Claude

- **README immer mitpflegen:** Jede Änderung an Funktionen, Bedienung, Aufbau, Einrichtung oder Tests wird im selben Commit in `README.md` nachgetragen. Gilt für alle künftigen Änderungen.
- Tests: `npm test` (Unit) und `npm run test:e2e` (Playwright). Neue Funktionen bekommen einen Test; beide müssen grün sein, bevor gepusht wird.
- Kein Build-Schritt: neue Dateien der App müssen in `.github/workflows/pages.yml` beim Kopieren nach `_site` ergänzt werden.
- Supabase-Projekt: `ncejldavjrxtekvmzouo`. Schemaänderungen als neue Datei in `supabase/migrations/`.
