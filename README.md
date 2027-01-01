# Español – Vokabeln lernen

Karteikarten-App für Spanisch: lernen mit Wiederholung im wachsenden Abstand, eigene Vokabeln eintragen (z. B. aus Duolingo) und Vokabeltests mit Statistik. Läuft im Browser auf Handy und PC; die Daten liegen in Supabase und sind auf allen Geräten gleich.

Live: https://bvbrulez.github.io/espanol/

## Funktionen

- **Lernen:** Karte zeigt das spanische Wort mit Beispielsatz (oder zuerst Deutsch, siehe Einstellungen). Karte antippen oder „Antwort zeigen“ deckt auf. Bewertung *Nochmal / Schwer / Gut / Leicht* bestimmt, wann das Wort wiederkommt (1 → 3 → 8 Tage …). Neue Wörter pro Tag: 10 (einstellbar), mehr auf Wunsch. Vorlesen über die Sprachausgabe des Geräts. Tastatur: Leertaste deckt auf, 1–4 bewertet.
  - **Karte als Mittelpunkt:** große Karte, Inhalt mittig, darüber der Fortschritt im Stapel („Karte 7 von 25“, ein „Nochmal“ zählt nicht als erledigt). Hat das Wort ein Thema, steht es als farbige Plakette oben auf der Karte.
  - **Wischen:** aufgedeckte Karte nach rechts wischen = *Gut*, nach links = *Nochmal*. Die Karte folgt dem Finger; losgelassen fliegt sie hinaus, wenn sie mit ihrem Schwung über knapp die halbe Kartenbreite hinaus landen würde, sonst federt sie zurück. Senkrecht wischen scrollt die Seite wie gewohnt.
  - **Rückgängig:** Nach jeder Bewertung zeigt die Meldung 5 Sekunden lang „Rückgängig“. Das stellt den alten Lernstand wieder her, legt die Karte wieder nach vorn und zieht die Karte vom Tagesziel ab.
  - **Aussprache üben:** 🎤 auf der Karte, Wort sprechen; die App zeigt, was sie verstanden hat, und ob es passt.
  - **Tagesziel und Serie:** Karte über dem Lernstapel: Flamme und Tage in Folge (ein Tag zählt, wenn Karten bewertet oder ein Test gemacht wurde; heute zählt erst, wenn etwas passiert ist) und Tagesziel 20 Karten mit Fortschrittsbalken. Gespeichert in der Tabelle `activity`.
- **Vokabeln:** Eingabemaske für Spanisch, Deutsch, optional Beispielsatz, Übersetzung und Thema (Vorschläge aus den vorhandenen Themen). Nach dem Speichern bleibt sie offen für das nächste Wort. Mehrere richtige Antworten mit Komma trennen („el niño, la niña“). Die Suche findet auch Themen.
  - **Themen:** Jedes Thema hat ein Symbol und eine Farbe (in Liste, Lernkarte, Test-Auswahl und Statistik). Über der Liste filtern Themen-Chips („Alle“, „🍽️ Essen & Trinken 21“ …), zusammen mit der Suche. Eigene Themen bekommen 🏷️ und Grau.
  - **Ändern und Löschen:** Wort in der Liste antippen. Auf dem Handy öffnet sich ein Blatt von unten (am Griff nach unten wegziehen oder *Abbrechen* schließt es), am Computer ein Dialog. Die Liste bleibt dabei an ihrer Stelle.
  - **Mehrere auf einmal einfügen:** eine Vokabel pro Zeile, `Spanisch; Deutsch; Beispielsatz; Übersetzung; Thema` (oder Tab-getrennt aus einer Tabelle). Zeilen ohne Spanisch oder Deutsch werden gemeldet und nichts übernommen; was schon in der Liste steht, wird übersprungen.
  - **Startpaket:** 177 Wörter aus `words.js` (eigene Duolingo-Liste mit Artikeln, Akzenten, Beispielsätzen und Themen). Beim ersten Start komplett übernehmen; kommen später Wörter ins Startpaket, bietet die Liste „N neue Wörter aus dem Startpaket übernehmen“ an. Gelöschte Startpaket-Wörter werden dabei wieder angeboten.
  - **Sicherung:** Vokabeln und Testergebnisse als CSV herunterladen (Semikolon, UTF-8, für Excel).
- **Test:** 15 Wörter, Deutsch → Spanisch, Antwort eintippen oder sprechen. Wahlweise nur ein Thema. Artikel, Groß-/Kleinschreibung und Satzzeichen zählen nicht; fehlt nur ein Akzent, ist es richtig mit Hinweis. Hat ein anderes eigenes Wort dieselbe deutsche Bedeutung (gefragt „die Freundin“, geantwortet *la amiga* statt *la novia*), zählt das als richtig mit Hinweis auf das gesuchte Wort. Zuerst kommen Wörter, die zuletzt falsch waren oder noch nie getestet wurden, dazu 3 zufällige. Danach: Ergebnis als Ring, der sich bis zur Prozentzahl füllt (bei 100 % mit kurzem Konfetti, außer bei *Bewegung reduzieren*), falsche Wörter, Verlauf der letzten 10 Tests und häufigste Fehler. Der Verbtest zeigt sein Ergebnis ebenso.
  - **Sonderzeichen:** Unter dem Eingabefeld (auch im Verbtest) eine Leiste mit á é í ó ú ñ ü ¿ ¡; ein Tipp setzt das Zeichen an der Cursorposition ein, die Tastatur bleibt offen.
  - **Automatisch weiter:** Ist die Antwort richtig (ohne Akzent-Hinweis), geht es nach gut einer Sekunde zur nächsten Frage. Bei falschen Antworten oder Hinweisen bleibt die Frage stehen. Abschaltbar in den Einstellungen.
  - **Vibration:** kurz bei richtig, doppelt bei falsch (Test und Verbtest). Nur auf Android; Safari auf dem iPhone erlaubt Webseiten keine Vibration. Abschaltbar.
  - **Sprechen:** Mikrofon-Knopf neben dem Eingabefeld antippen und das Wort auf Spanisch sagen; das Gehörte erscheint im Feld und wird sofort geprüft. Wer nach dem Antippen doch tippt, beendet damit das Zuhören; auch der Wechsel zur nächsten Frage beendet es. Ein verspätetes Ergebnis wird verworfen und prüft nie von selbst eine andere Frage. Die Spracherkennung des Browsers (Web Speech API, `es-ES`) liefert bis zu 5 Varianten; ist eine davon richtig, zählt die Antwort (`pickHeard` in `srs.js`). Geht in Chrome, Edge und Safari (iPhone ab iOS 14.5) und braucht beim ersten Mal die Erlaubnis fürs Mikrofon. Chrome schickt die Aufnahme dafür an Google, Safari an Apple. In Browsern ohne Spracherkennung (z. B. Firefox) fehlt der Knopf, Eintippen geht immer.
- **Nachschlagen:** ein Tab mit Umschalter *Verben | Zahlen | Zeiten* (Adressen `#verben`, `#zahlen`, `#zeiten`). Jeder Bereich hat einen kleinen Test mit 10 Fragen: eintippen (mit Sonderzeichen-Leiste), sofortige Prüfung, am Ende der Ergebnis-Ring. Diese Tests werden nicht gespeichert; wer den Bereich wechselt, beendet den laufenden Test.
  - **Verben:** 50 häufige Verben mit allen sechs Personen (yo … ellos) in drei Zeiten: **Präsens**, **Perfekt** (*haber* + Partizip, unregelmäßige Partizipien wie *hecho*, *dicho*, *visto* markiert) und **Futur mit ir a** (*voy a hablar*). Im Präsens Beispielsatz und Hinweis, was unregelmäßig ist. Filter *Alle / Unregelmäßig / Regelmäßig* und Suche.
    - **Verbtest:** 10 Fragen in der gewählten Zeit („tener · nosotros → tenemos“), Antwort eintippen, am Ende das Ergebnis. Wird nicht gespeichert.
  - **Zahlen:** 0–100 als Raster mit Zahl und Wort, Antippen liest vor. Farbig markiert sind Zahlen mit eigener Regel (0–15 eigene Wörter, 16–19 und 21–29 ein Wort, 100 = cien). Darunter die Regeln mit Ausnahmen: dieciséis/veintidós/veintitrés/veintiséis mit Akzent, ab 31 „y“, uno → un/una vor Nomen (veintiún años), cien/ciento, 200–900 mit Geschlecht und quinientos/setecientos/novecientos, mil ohne „un“, Jahre, Komma und Punkt, Ordnungszahlen 1.–10. (primer/tercer). **Zahlentest:** zufällige Zahl 0–100 als Wort schreiben.
  - **Zeiten:** Wochentage, Monate, Jahreszeiten, Tageszeiten (mit hoy, mañana, ayer …), Uhrzeit (Beispiele und die aktuelle Uhrzeit auf Spanisch) und Datum (heute als Satz), jeweils mit Hinweisen und Ausnahmen: klein geschrieben, el lunes / los lunes, nur sábados/domingos mit Plural-s, setiembre, Südhalbkugel, mañana = morgen und Morgen, es la una statt son las, y bis halb und menos danach, „halb drei“ = las dos y media, el uno / el primero. **Zeitentest:** gemischt Wochentag, Monat, Jahreszeit, Tageszeit, Uhrzeit („14:30 Uhr → son las dos y media“, mit oder ohne „son las“) und Datum („1. Januar → el uno / el primero de enero“).
- **Statistik (eigener Tab):** Kacheln für Tage in Folge, gelernte Wörter, sichere Wörter (Abstand ≥ 3 Wochen) und den Testschnitt. Darunter:
  - **Lernkalender:** letzte 18 Wochen, je Tag ein Kästchen, je dunkler, desto mehr Karten im Verhältnis zum Tagesziel. Antippen oder Überfahren zeigt Datum, Karten und ob ein Test war.
  - **Gelernte Wörter:** Kurve, wie viele Wörter du mindestens einmal gelernt hast (nach `learned_on`). Antippen setzt ein Fadenkreuz und zeigt den Stand an dem Tag; „Als Tabelle“ zeigt die Werte wochenweise.
  - **Fortschritt je Thema:** Balken mit dem Anteil gelernter Wörter je Thema.
- **Offline:** Ein Service Worker (`sw.js`) hält die App und die Supabase-Bibliothek im Gerät (immer zuerst das Netz, ohne Netz der gespeicherte Stand). Wörter, Tests und Aktivität werden zusätzlich im Browser gespeichert. Ohne Netz: Lernen, Tests und Verben gehen mit dem gespeicherten Stand; Bewertungen, Testergebnisse und Tagesaktivität warten in einer Warteschlange (`outbox.js`, `localStorage`) und werden gesendet, sobald wieder Netz da ist („N Änderungen übertragen“). Neue Vokabeln anlegen, löschen und das Startpaket übernehmen brauchen eine Verbindung. In der Kopfzeile steht dann „offline“. Gilt ab dem zweiten Öffnen auf dem Gerät.
- **Kopfzeile:** Titel, der Stand der Ansicht (z. B. „3 fällig · 7 neu“), bei Bedarf „offline“, und ⚙︎ für das Menü. E-Mail, Dunkelmodus und Abmelden stehen im Menü, damit oben auf dem Handy Platz bleibt.
- **Symbole:** Anhören, Mikrofon, Flamme, Haken und Mond sind eigene SVG-Symbole statt Emoji und sehen auf jedem Gerät gleich aus. Nur die Themen nutzen Emoji.
- **Menü und Einstellungen (⚙︎):** oben das angemeldete Konto mit *Abmelden* und der Schalter für den Dunkelmodus, darunter Tagesziel, neue Wörter pro Tag, Lernrichtung (Spanisch → Deutsch oder umgekehrt), Stimme (Spanien oder Lateinamerika, gilt auch für die Spracherkennung), Sprechtempo, automatisch weiter im Test, Vibration. Gespeichert im Browser (`localStorage`, Schlüssel `settings`, geprüft in `settings.js`), gelten also nur auf diesem Gerät.
- **Dunkelmodus:** Schalter im Menü ⚙︎. Ohne Wahl folgt die App der Systemeinstellung; die Wahl wird im Browser gespeichert (`localStorage`, Schlüssel `theme`) und gilt nur auf diesem Gerät.
- **Design:** Apple-Stil, responsiv. Fünf Tabs: Lernen, Test, Vokabeln, Nachschlagen (Verben, Zahlen, Zeiten), Statistik. Handy: Tab-Leiste unten. Ab 760 px Breite: Segment-Navigation oben, Vokabeln als Formular und Liste nebeneinander, Verben im Raster. Berücksichtigt *Bewegung reduzieren*, *Transparenz reduzieren* und *Mehr Kontrast*.
- **Version:** Der Footer zeigt Version und Zeitpunkt der veröffentlichten Fassung, z. B. „Version 1.1.0 · 31.12.2026, 18:00“ (lokal: „Version dev“).
- **Aufs Handy speichern:** Link im Footer. Android/Chrome öffnet den Installationsdialog, iPhone und Computer zeigen eine Anleitung. Als installierte App ist der Link ausgeblendet, die Version bleibt sichtbar. Symbole in `icons/` (SVG fürs Favicon, PNGs für Home-Bildschirm und Manifest).

## Aufbau

```
src/                   die App, genau so veröffentlicht (kein Build-Schritt)
  index.html   Gerüst, Styles, Sicherheitsregel (CSP)
  theme.js     Hell/Dunkel-Umschaltung (läuft vor dem ersten Zeichnen)
  app.js       Oberfläche (Anmelden, Lernen, Test, Vokabeln, Nachschlagen, Statistik, Einstellungen, Installieren)
  srs.js       Lernlogik ohne DOM: Abstände, Antwortprüfung, gleiche Bedeutung, gesprochene Antwort, Testauswahl, Sammeleingabe, Tagesserie, CSV (getestet)
  db.js        Supabase-Zugriff, Zwischenspeicher fürs Offline-Lernen
  vendor/supabase.js   Supabase-Bibliothek, selbst ausgeliefert (Kopie aus dem npm-Paket, siehe Sicherheit)
  settings.js  Einstellungen pro Gerät: Standardwerte, Grenzen, laden/speichern (getestet)
  outbox.js    Warteschlange für Änderungen ohne Netz (getestet)
  sw.js        Service Worker: App-Dateien offline verfügbar
  words.js     Startpaket (eigene Wortliste mit Themen)
  verbs.js     Verben in Präsens, Perfekt und Futur (ir a), Verbtest-Fragen (getestet)
  numbers.js   Zahlen 0–100 als Wort, Markierungen, Ordnungszahlen, Hinweise, Zahlentest-Fragen (getestet)
  times.js     Wochentage, Monate, Jahreszeiten, Tageszeiten, Uhrzeit und Datum als Text, Hinweise, Zeitentest-Fragen (getestet)
  config.js    Supabase-Adresse und öffentlicher Schlüssel
  version.js   Version und Zeitstempel; lokal "dev", beim Veröffentlichen von der Action überschrieben
  manifest.webmanifest, icons/   App-Name und Symbole für den Home-Bildschirm
supabase/migrations/   Datenbank: Tabellen words (mit Thema), tests und activity, Zugriffsregeln
tests/unit/  node --test: Lernlogik, Verben, Zahlen, Zeiten, Startpaket, Warteschlange, Einstellungen, Versionsnummer
tests/e2e/   Playwright: alle Abläufe im Browser, Handy und Desktop, dazu Offline-Start mit Service Worker und Fehlerfälle; fake-db.js ersetzt Supabase
tests/coverage.mjs, tests/coverage.config.mjs   Testabdeckung messen (npm run coverage)
```

## Einrichtung

1. **Supabase:** neues Projekt anlegen. Im SQL Editor alle Dateien aus `supabase/migrations/` nacheinander ausführen (Reihenfolge der Dateinamen).
2. **Konto:** Authentication → Users → *Add user* mit E-Mail und Passwort. Unter Authentication → Sign In / Providers *Allow new users to sign up* ausschalten, damit sich niemand sonst registriert.
3. **src/config.js:** Project URL und Publishable key (Settings → API Keys) eintragen. Die Project URL auch in `src/index.html` bei `connect-src` der Sicherheitsregel eintragen, sonst blockiert der Browser die Verbindung.
4. **GitHub Pages:** Settings → Pages → Source *GitHub Actions*. Jeder Push auf `main` testet und veröffentlicht.
5. **Aufs Handy:** Seite öffnen, Teilen → *Zum Home-Bildschirm*.

## Entwickeln

```sh
npm install                          # einmalig: Playwright
npx playwright install chromium      # einmalig: Browser für die Tests
npm test                             # Unit-Tests (schnell, ohne Browser)
npm run test:e2e                     # Browser-Tests; startet selbst einen Server auf Port 8813
npm run coverage                     # beide Testarten mit Abdeckungsmessung, Bericht in coverage/index.html
python3 -m http.server 8000 -d src   # lokal ansehen: http://localhost:8000 (echte Supabase-Daten)
```

Die Browser-Tests laufen ohne Supabase: `tests/e2e/fake-db.js` ersetzt `db.js` und hält alles im Speicher. Anmelden klappt dort mit jeder E-Mail und dem Passwort `richtig`. Die Spracherkennung wird in den Tests ebenfalls nachgebildet. Fehler lassen sich gezielt auslösen: `window.__fail = "error"` (oder `"offline"`) lässt den nächsten Schreibzugriff scheitern, `__fake.failLoad` das Laden.

### Testabdeckung

`npm run coverage` führt Unit- und Browser-Tests aus und misst dabei, welcher Code lief (V8-Abdeckung aus Node und Chromium, zusammengeführt mit `monocart-coverage-reports`). Ausgabe:

- im Terminal eine Tabelle je Datei: **Bytes, Anweisungen (Statements), Zweige (Branches), Funktionen, Zeilen** in Prozent und die nicht getroffenen Zeilen,
- `coverage/index.html`: Bericht zum Durchklicken, nicht getroffener Code ist rot markiert (öffnen mit `open coverage/index.html`),
- `coverage/lcov.info` für Editoren (z. B. die VS-Code-Erweiterung *Coverage Gutters*) und `coverage/coverage-summary.json`.

Nicht gemessen: `db.js` (in den Browser-Tests steht dort die Attrappe; die echte Datei spricht mit Supabase), `sw.js` (Service Worker, eigener Prozess), `version.js` (erzeugt). Code, der vor einem Neuladen der Seite lief (Anmelden, Abmelden), zählt Chromium nach dem Neuladen nicht mehr mit; er ist trotzdem getestet. Stand 1.4.0: Zeilen ≈ 93 %, Funktionen ≈ 91 %, Zweige ≈ 87 %; alle Dateien außer `app.js` 100 %.

Die GitHub Action führt vor jeder Veröffentlichung beide Testarten aus und veröffentlicht dann den Ordner `src/` (mit eingetragener Version in `version.js`). Schlägt ein Test fehl, bleibt die alte Seite online.

## Sicherheit

- **Zugriffsregeln (RLS):** Jede Tabelle lässt angemeldete Nutzer nur ihre eigenen Zeilen lesen und ändern. Ohne Anmeldung gibt es keinerlei Tabellenrechte (`permission denied`), nur die Funktion `keepalive`. Rechte wie TRUNCATE, REFERENCES und TRIGGER sind entzogen, auch für künftige Tabellen (`supabase/migrations/20270101120000_rechte_aufraeumen.sql`).
- **Keine Registrierung:** Konten legt nur der Inhaber im Supabase-Dashboard an.
- **Nur eigene Skripte:** Die Supabase-Bibliothek kommt nicht vom CDN, sondern liegt in `src/vendor/supabase.js`. Sie ist Byte für Byte die Datei `dist/umd/supabase.js` aus dem npm-Paket `@supabase/supabase-js`, dessen Version und Prüfsumme in `package-lock.json` stehen; ein Unit-Test prüft die Gleichheit. **Aktualisieren:** `npm install -D -E @supabase/supabase-js@<version>`, dann `cp node_modules/@supabase/supabase-js/dist/umd/supabase.js src/vendor/`, Tests laufen lassen.
- **Content Security Policy** (`<meta http-equiv="Content-Security-Policy">` in `index.html`): Skripte nur von der eigenen Seite, keine eingebetteten Skripte, Verbindungen nur zur eigenen Seite und zu Supabase, keine Plugins, kein `<base>`. Rutscht trotz Maskierung Schadcode in die Seite, kann er weder Skripte nachladen noch Daten wegschicken. Ein Browser-Test prüft, dass eingeschleuste und fremde Skripte sowie Anfragen an fremde Server blockiert werden und die App selbst keine Regel verletzt. Neue Quellen (z. B. ein weiterer Dienst) müssen dort freigegeben werden. Grenze: Styles im HTML sind erlaubt (`'unsafe-inline'`), weil die App Farben und Fortschritt per `style` setzt.
- **Maskierung:** Alles, was aus Eingaben stammt, wird vor dem Einfügen ins HTML maskiert (`esc` in `app.js`, mit Test).

## Versionen und Veröffentlichen

Versionen folgen [SemVer](https://semver.org/lang/de/) und stehen in `package.json`:

- **Patch** (1.0.**1**): Fehlerbehebung, Korrektur von Wörtern
- **Minor** (1.**1**.0): neue Funktion oder neue Wörter
- **Major** (**2**.0.0): Änderung, die gespeicherte Daten oder gewohnte Bedienung bricht

Ablauf: Version in `package.json` erhöhen, README nachtragen, beide Testarten grün, committen. **Gepusht wird nur nach Freigabe durch den Inhaber.** Nach dem Push bekommt der Commit das Tag `vX.Y.Z`. Die Action trägt Version und Commit-Zeit in `version.js` ein, die App zeigt beides im Footer.

**Regel:** Jede Änderung an Funktionen, Aufbau oder Einrichtung wird in dieser README nachgetragen.

Kostenlose Supabase-Projekte pausieren nach einer Woche ohne Zugriff; `keepalive.yml` fragt sie zweimal pro Woche an.
