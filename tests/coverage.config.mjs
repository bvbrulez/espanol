// Gemeinsame Einstellungen für den Abdeckungsbericht (npm run coverage)
export default {
  name: "Español – Testabdeckung",
  outputDir: "coverage",
  reports: ["v8", "console-details", "json-summary", "lcovonly"],
  // nur die eigenen App-Dateien. Nicht dabei: Tests, die Bibliothek vom CDN, version.js (erzeugt) und db.js –
  // in den Browser-Tests steht dort die Attrappe tests/e2e/fake-db.js, die echte Datei läuft nur gegen Supabase.
  entryFilter: e => /^(file:\/\/.*\/espanol\/src\/|http:\/\/127\.0\.0\.1:8813\/)[^/]+\.js(\?|$)/.test(e.url) && !/\/(db|version)\.js/.test(e.url),
  // Unit-Tests (file://…/srs.js) und Browser (http://127.0.0.1:8813/srs.js) zur selben Datei zusammenführen
  sourcePath: p => p.replace(/^.*?([^/]+\.js)$/, "$1"),
};
