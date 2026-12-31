# Español – Hinweise für Claude

- **README immer mitpflegen:** Jede Änderung an Funktionen, Bedienung, Aufbau, Einrichtung oder Tests wird im selben Commit in `README.md` nachgetragen. Gilt für alle künftigen Änderungen.
- **Pushen nur nach Freigabe:** Vor jedem `git push` (auch Tags) den Inhaber fragen und auf ein Ja warten. Committen lokal ist erlaubt.
- **SemVer:** Vor dem Push die Version in `package.json` erhöhen (Patch = Fehler/Korrektur, Minor = Funktion/neue Wörter, Major = bricht Daten oder Bedienung). Nach dem Push das Tag `vX.Y.Z` setzen und pushen (mit derselben Freigabe). Die Action schreibt Version und Commit-Zeit in `version.js`; die App zeigt sie im Footer.
- Tests: `npm test` (Unit) und `npm run test:e2e` (Playwright). Neue Funktionen bekommen einen Test; beide müssen grün sein, bevor gepusht wird. `npm run coverage` zeigt die Abdeckung; neue Logik in eigene Module (wie `numbers.js`, `times.js`) mit Unit-Tests, die Oberfläche über Playwright.
- Kein Build-Schritt: alles, was ausgeliefert wird, liegt in `src/` und wird so veröffentlicht. Tests, Migrationen und Konfiguration bleiben außerhalb von `src/`.
- Supabase-Projekt: `ncejldavjrxtekvmzouo`. Schemaänderungen als neue Datei in `supabase/migrations/`.
