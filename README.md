# Español – Vokabeln lernen

Karteikarten-App für Spanisch: lernen mit Wiederholung im wachsenden Abstand, eigene Vokabeln eintragen (z. B. aus Duolingo) und Vokabeltests mit Statistik. Läuft im Browser auf Handy und PC; die Daten liegen in Supabase und sind auf allen Geräten gleich.

Live: https://bvbrulez.github.io/espanol/

## Funktionen

- **Lernen:** Karte zeigt das spanische Wort mit Beispielsatz, „Antwort zeigen“ deckt die Übersetzung auf. Bewertung *Nochmal / Schwer / Gut / Leicht* bestimmt, wann das Wort wiederkommt (1 → 3 → 8 Tage …). Höchstens 10 neue Wörter pro Tag, mehr auf Wunsch. Vorlesen über die Sprachausgabe des Geräts. Tastatur: Leertaste deckt auf, 1–4 bewertet.
- **Vokabeln:** Eingabemaske für Spanisch, Deutsch und optional einen Beispielsatz. Nach dem Speichern bleibt sie offen für das nächste Wort. Mehrere richtige Antworten mit Komma trennen („el niño, la niña“). Antippen in der Liste zum Ändern oder Löschen. Beim ersten Start lässt sich das Startpaket (177 Wörter aus `words.js`: eigene Duolingo-Liste mit Artikeln, Akzenten und Beispielsätzen) übernehmen.
- **Test:** 15 Wörter, Deutsch → Spanisch, Antwort eintippen oder sprechen. Artikel, Groß-/Kleinschreibung und Satzzeichen zählen nicht; fehlt nur ein Akzent, ist es richtig mit Hinweis. Zuerst kommen Wörter, die zuletzt falsch waren oder noch nie getestet wurden, dazu 3 zufällige. Danach: Ergebnis, falsche Wörter, Verlauf der letzten 10 Tests und häufigste Fehler.
  - **Sprechen:** Mikrofon-Knopf neben dem Eingabefeld antippen und das Wort auf Spanisch sagen; das Gehörte erscheint im Feld und wird sofort geprüft. Die Spracherkennung des Browsers (Web Speech API, `es-ES`) liefert bis zu 5 Varianten; ist eine davon richtig, zählt die Antwort (`pickHeard` in `srs.js`). Geht in Chrome, Edge und Safari (iPhone ab iOS 14.5) und braucht beim ersten Mal die Erlaubnis fürs Mikrofon. Chrome schickt die Aufnahme dafür an Google, Safari an Apple. In Browsern ohne Spracherkennung (z. B. Firefox) fehlt der Knopf, Eintippen geht immer.
- **Verben:** 50 häufige Verben im Präsens mit allen sechs Personen (yo … ellos), Beispielsatz und Hinweis, was unregelmäßig ist. Regelmäßige Formen werden nach den Mustern -ar/-er/-ir gebildet; abweichende Formen sind markiert. Filter *Alle / Unregelmäßig / Regelmäßig* und Suche.
- **Kopfzeile:** zeigt die E-Mail des angemeldeten Kontos und *Abmelden*.
- **Dunkelmodus:** Schalter 🌙 in der Kopfzeile. Ohne Wahl folgt die App der Systemeinstellung; die Wahl wird im Browser gespeichert (`localStorage`, Schlüssel `theme`) und gilt nur auf diesem Gerät.
- **Design:** Apple-Stil, responsiv. Handy: Tab-Leiste unten. Ab 760 px Breite: Segment-Navigation oben, Vokabeln als Formular und Liste nebeneinander, Verben im Raster. Berücksichtigt *Bewegung reduzieren*, *Transparenz reduzieren* und *Mehr Kontrast*.
- **Version:** Der Footer zeigt Version und Zeitpunkt der veröffentlichten Fassung, z. B. „Version 1.0.0 · 31.12.2026, 18:00“ (lokal: „Version dev“).
- **Aufs Handy speichern:** Link im Footer. Android/Chrome öffnet den Installationsdialog, iPhone und Computer zeigen eine Anleitung. Als installierte App ist der Link ausgeblendet, die Version bleibt sichtbar. Symbole in `icons/` (SVG fürs Favicon, PNGs für Home-Bildschirm und Manifest).

## Aufbau

```
index.html   Gerüst, Styles, Hell/Dunkel-Umschaltung (läuft vor dem ersten Zeichnen)
app.js       Oberfläche (Anmelden, Lernen, Test, Vokabeln, Verben, Installieren)
srs.js       Lernlogik ohne DOM: Abstände, Antwortprüfung, gesprochene Antwort, Testauswahl (getestet)
db.js        Supabase-Zugriff (Bibliothek vom CDN, kein Build-Schritt)
words.js     Startpaket (eigene Wortliste)
verbs.js     Verben im Präsens: Regel und unregelmäßige Formen (getestet)
config.js    Supabase-Adresse und öffentlicher Schlüssel
version.js   Version und Zeitstempel; lokal "dev", beim Veröffentlichen von der Action überschrieben
manifest.webmanifest, icons/   App-Name und Symbole für den Home-Bildschirm
supabase/migrations/   Datenbank: Tabellen words und tests, Zugriffsregeln
tests/unit/  node --test: Lernlogik, Verben, Startpaket, Versionsnummer
tests/e2e/   Playwright: alle Abläufe im Browser, Handy und Desktop; fake-db.js ersetzt Supabase
```

## Einrichtung

1. **Supabase:** neues Projekt anlegen. Im SQL Editor alle Dateien aus `supabase/migrations/` nacheinander ausführen (Reihenfolge der Dateinamen).
2. **Konto:** Authentication → Users → *Add user* mit E-Mail und Passwort. Unter Authentication → Sign In / Providers *Allow new users to sign up* ausschalten, damit sich niemand sonst registriert.
3. **config.js:** Project URL und Publishable key (Settings → API Keys) eintragen.
4. **GitHub Pages:** Settings → Pages → Source *GitHub Actions*. Jeder Push auf `main` testet und veröffentlicht.
5. **Aufs Handy:** Seite öffnen, Teilen → *Zum Home-Bildschirm*.

## Entwickeln

```sh
npm install                          # einmalig: Playwright
npx playwright install chromium      # einmalig: Browser für die Tests
npm test                             # Unit-Tests (schnell, ohne Browser)
npm run test:e2e                     # Browser-Tests; startet selbst einen Server auf Port 8813
python3 -m http.server 8000          # lokal ansehen: http://localhost:8000 (echte Supabase-Daten)
```

Die Browser-Tests laufen ohne Supabase: `tests/e2e/fake-db.js` ersetzt `db.js` und hält alles im Speicher. Anmelden klappt dort mit jeder E-Mail und dem Passwort `richtig`. Die Spracherkennung wird in den Tests ebenfalls nachgebildet.

Die GitHub Action führt vor jeder Veröffentlichung beide Testarten aus. Schlägt ein Test fehl, bleibt die alte Seite online.

## Versionen und Veröffentlichen

Versionen folgen [SemVer](https://semver.org/lang/de/) und stehen in `package.json`:

- **Patch** (1.0.**1**): Fehlerbehebung, Korrektur von Wörtern
- **Minor** (1.**1**.0): neue Funktion oder neue Wörter
- **Major** (**2**.0.0): Änderung, die gespeicherte Daten oder gewohnte Bedienung bricht

Ablauf: Version in `package.json` erhöhen, README nachtragen, beide Testarten grün, committen. **Gepusht wird nur nach Freigabe durch den Inhaber.** Nach dem Push bekommt der Commit das Tag `vX.Y.Z`. Die Action trägt Version und Commit-Zeit in `version.js` ein, die App zeigt beides im Footer.

**Regel:** Jede Änderung an Funktionen, Aufbau oder Einrichtung wird in dieser README nachgetragen.

Kostenlose Supabase-Projekte pausieren nach einer Woche ohne Zugriff; `keepalive.yml` fragt sie zweimal pro Woche an.
