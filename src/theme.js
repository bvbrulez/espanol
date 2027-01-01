// Hell/Dunkel: gespeicherte Wahl, sonst Systemeinstellung. Läuft vor dem ersten Zeichnen.
function isDark() { const t = localStorage.getItem("theme"); return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; }
function applyTheme() {
  document.documentElement.style.colorScheme = localStorage.getItem("theme") || "";
  document.querySelector('meta[name="theme-color"]').content = isDark() ? "#000000" : "#f2f2f7";
}
applyTheme();
