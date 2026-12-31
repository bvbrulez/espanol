# Español – Vokabeln lernen

Karteikarten-App für Spanisch: lernen mit Wiederholung im wachsenden Abstand, eigene Vokabeln eintragen (z. B. aus Duolingo) und Vokabeltests mit Statistik. Läuft im Browser auf Handy und PC; die Daten liegen in Supabase und sind auf allen Geräten gleich.

## Funktionen

- **Lernen:** Karte zeigt das spanische Wort mit Beispielsatz, „Antwort zeigen“ deckt die Übersetzung auf. Bewertung *Nochmal / Schwer / Gut / Leicht* bestimmt, wann das Wort wiederkommt (1 → 3 → 8 Tage …). Höchstens 10 neue Wörter pro Tag, mehr auf Wunsch. Vorlesen über die Sprachausgabe des Geräts. Tastatur: Leertaste deckt auf, 1–4 bewertet.
- **Vokabeln:** Eingabemaske für Spanisch, Deutsch und optional einen Beispielsatz. Nach dem Speichern bleibt sie offen für das nächste Wort. Mehrere richtige Antworten mit Komma trennen („el niño, la niña“). Antippen in der Liste zum Ändern oder Löschen. Beim ersten Start lässt sich das Startpaket (31 Wörter aus `words.js`) übernehmen.
- **Test:** 15 Wörter, Deutsch → Spanisch, Antwort eintippen. Artikel, Groß-/Kleinschreibung und Satzzeichen zählen nicht; fehlt nur ein Akzent, ist es richtig mit Hinweis. Zuerst kommen Wörter, die zuletzt falsch waren oder noch nie getestet wurden, dazu 3 zufällige. Danach: Ergebnis, falsche Wörter, Verlauf der letzten 10 Tests und häufigste Fehler.
- **Verben:** die 50 Verben des Startpakets im Präsens mit allen sechs Personen (yo … ellos), Beispielsatz und Hinweis, was unregelmäßig ist. Regelmäßige Formen werden nach den Mustern -ar/-er/-ir gebildet; abweichende Formen sind markiert. Filter *Alle / Unregelmäßig / Regelmäßig* und Suche.

## Aufbau

```
index.html   Gerüst und Styles
app.js       Oberfläche (Anmelden, Lernen, Test, Vokabeln)
srs.js       Lernlogik ohne DOM: Abstände, Antwortprüfung, Testauswahl (getestet)
db.js        Supabase-Zugriff (Bibliothek vom CDN, kein Build-Schritt)
words.js     Startpaket (eigene Wortliste)
verbs.js     Verben im Präsens: Regel und unregelmäßige Formen (getestet)
config.js    Supabase-Adresse und öffentlicher Schlüssel
supabase/migrations/   Datenbank: Tabellen words und tests, Zugriffsregeln
tests/       node --test
```

## Einrichtung

1. **Supabase:** neues Projekt anlegen. Im SQL Editor alle Dateien aus `supabase/migrations/` nacheinander ausführen (Reihenfolge der Dateinamen).
2. **Konto:** Authentication → Users → *Add user* mit E-Mail und Passwort. Unter Authentication → Sign In / Providers *Allow new users to sign up* ausschalten, damit sich niemand sonst registriert.
3. **config.js:** Project URL und Publishable key (Settings → API Keys) eintragen.
4. **GitHub Pages:** Settings → Pages → Source *GitHub Actions*. Jeder Push auf `main` testet und veröffentlicht.
5. **Aufs Handy:** Seite öffnen, Teilen → *Zum Home-Bildschirm*.

## Entwickeln

```sh
npm test                       # Lernlogik testen
python3 -m http.server 8000    # lokal ansehen: http://localhost:8000
```

Kostenlose Supabase-Projekte pausieren nach einer Woche ohne Zugriff; `keepalive.yml` fragt sie zweimal pro Woche an.
