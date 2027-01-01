// Oberfläche: Anmelden, Lernen, Test, Vokabeln
import { addTest, addWords, deleteWord, hasCache, loadActivity, loadTests, loadWords, OfflineError, remember, saveActivity, sb, status, sync, updateWord } from "./db.js";
import { checkAnswer, checkTest, day, next, parseBulk, pickHeard, pickTest, streak, toCsv, wordStats } from "./srs.js";
import { conjugate, participleIrregular, PERSONS, PERSONS_DE, regular, TENSES, verbQuestion, VERBS } from "./verbs.js";
import { BASIS } from "./words.js";
import { NUMBER_HINTS, numberNote, numberQuestion, numberWord, ORDINALS } from "./numbers.js";
import { clockText, dateText, DAYS, DAYTIMES, MONTHS, RELATIVE, SEASONS, TIME_HINTS, timeQuestion } from "./times.js";
import { BUILT, VERSION } from "./version.js";
import { loadSettings, saveSettings, VOICES } from "./settings.js";

let SET = loadSettings(localStorage);
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const S = { words: [], tests: [], activity: [], learn: null, test: null, topic: "", filter: "", bulkOpen: false, verbQ: "", verbKind: "alle", tense: "praesens", quiz: null };

/* ---------- Symbole (statt Emoji: sehen auf jedem Gerät gleich aus) ---------- */
const ICONS = {
  speaker: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  flame: '<path class="fill" d="M12 2.5c.6 3.6 5.5 5.6 5.5 11.2a5.5 5.5 0 0 1-11 0c0-2.6 1.3-4.3 2.7-5.3.2 1.9 1 3 2.1 3.4-.5-3.1.1-6.6.7-9.3z"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
};
const ic = (name, cls = "") => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/* ---------- Themen: Symbol und Farbe ---------- */
const TOPIC_STYLE = {
  "Grundwörter": ["🔤", "#8e8e93"], "Begrüßung & Floskeln": ["👋", "#ff9f0a"], "Essen & Trinken": ["🍽️", "#ff6b3d"],
  "Familie & Leute": ["👪", "#bf5af2"], "Freizeit": ["🎭", "#ff375f"], "Wetter & Zeit": ["☀️", "#ffcc00"],
  "Kleidung": ["👕", "#5e5ce6"], "Wohnen & Stadt": ["🏠", "#30b0c7"], "Reisen & Verkehr": ["✈️", "#0a84ff"], "Sprachen": ["💬", "#34c759"],
};
const topicStyle = t => TOPIC_STYLE[t] || ["🏷️", "#8e8e93"];
const emo = t => `<span class="emo" aria-hidden="true">${topicStyle(t)[0]}</span>`;
const pill = t => t ? `<span class="pill" style="--c:${topicStyle(t)[1]}">${emo(t)}${esc(t)}</span>` : "";

let toastT;
/** Kurze Meldung unten; action = { label, run } zeigt einen Knopf daneben (z. B. „Rückgängig“). */
function toast(msg, action) {
  const t = $("#toast");
  t.innerHTML = `<span>${esc(msg)}</span>${action ? `<button type="button">${esc(action.label)}</button>` : ""}`;
  t.querySelector("button")?.addEventListener("click", () => { t.hidden = true; action.run(); });
  t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, action ? 5000 : 3000);
}
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
// Kurze Vibration bei richtig/falsch (Android; iPhone-Browser können das nicht)
const buzz = ok => SET.vibrate && navigator.vibrate?.(ok ? 20 : [40, 60, 40]);
const fail = x => { console.error(x); toast(x instanceof OfflineError ? "Dafür brauchst du eine Verbindung zum Internet." : "Das hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal."); };

function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SET.voice; u.rate = SET.rate;
    const vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => v.lang.replace("_", "-") === SET.voice) || vs.find(v => v.lang.startsWith("es")) || null;
    speechSynthesis.speak(u);
  } catch (x) {}
}

/* ---------- Version im Footer ---------- */
$("#version").textContent = BUILT
  ? `Version ${VERSION} · ${new Date(BUILT).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}`
  : `Version ${VERSION}`;

/* ---------- Hell/Dunkel (isDark, applyTheme: index.html) ---------- */
const syncSwitch = () => $("#theme")?.setAttribute("aria-checked", isDark()); // Schalter steht im Menü ⚙︎
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { applyTheme(); syncSwitch(); });

/* ---------- Aufs Handy speichern ---------- */
// Chrome/Android bietet einen eigenen Installationsdialog an; sonst (iPhone, Desktop) erklären wir den Weg.
let installEvt = null;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });
addEventListener("appinstalled", () => { installEvt = null; toast("Gespeichert. Du findest die App jetzt auf dem Home-Bildschirm."); });
$("#install").addEventListener("click", async () => {
  if (installEvt) { installEvt.prompt(); await installEvt.userChoice; installEvt = null; return; }
  $("#howto-url").textContent = location.origin + location.pathname;
  $("#howto").showModal();
});

/* ---------- Navigation ---------- */
const VIEWS = { lernen: viewLearn, test: viewTest, vokabeln: viewWords, verben: viewVerbs, zahlen: viewNumbers, zeiten: viewTimes, statistik: viewStats };
const LOOKUP = ["verben", "zahlen", "zeiten"]; // ein Tab „Nachschlagen“ mit Umschalter
const view = () => VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "lernen";
function render() {
  stopListening(); // neue Ansicht oder Frage: Zuhören beenden, damit kein verspätetes Ergebnis in die falsche Frage läuft
  for (const a of document.querySelectorAll("nav a")) a.setAttribute("aria-current", a.hash === "#" + (LOOKUP.includes(view()) ? "verben" : view()) ? "page" : "false");
  VIEWS[view()]();
}
addEventListener("hashchange", () => {
  render(); scrollTo(0, 0);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) $("main").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
});

/* ---------- Tagesziel und Serie ---------- */
const todayCards = () => S.activity.find(a => a.day === day())?.cards || 0;
const activeDays = () => new Set([...S.activity.filter(a => a.cards > 0).map(a => a.day), ...S.tests.map(t => day(0, new Date(t.at)))]);
function goalCard() {
  const n = todayCards(), s = streak(activeDays());
  return `<section class="card goal"><div><b>${s ? `${ic("flame", "flame")}${s} ${s === 1 ? "Tag" : "Tage"} in Folge` : "Heute geht's los"}</b>
    <span class="sub">Tagesziel: ${Math.min(n, SET.goal)} von ${SET.goal} Karten${n >= SET.goal ? ` ${ic("check", "okc")}` : ""}</span></div>
    <span class="track"><i style="width:${Math.min(100, n / SET.goal * 100)}%"></i></span></section>`;
}
function countCard() {
  const t = day();
  let a = S.activity.find(x => x.day === t);
  if (!a) S.activity.push(a = { day: t, cards: 0 });
  a.cards++;
  saveActivity(t, a.cards).catch(console.error); // nur Statistik: ein Fehler hier soll das Lernen nicht stören
}

/* ---------- Lernen ---------- */
function buildQueue() {
  const t = day();
  const due = S.words.filter(w => w.due && w.due <= t).sort(() => Math.random() - 0.5);
  const newToday = S.words.filter(w => w.learned_on === t).length;
  const fresh = S.words.filter(w => !w.due).slice(0, Math.max(0, SET.newPerDay + (S.learn?.extra || 0) - newToday));
  const queue = [...due];
  fresh.forEach((w, n) => queue.splice(Math.min(queue.length, n * 3 + 2), 0, w)); // neue zwischen die fälligen
  S.learn = { queue, shown: false, done: 0, extra: S.learn?.extra || 0 };
}

function viewLearn() {
  if (!S.learn) buildQueue();
  const L = S.learn, main = $("main");
  if (!S.words.length) return emptyWords(main);
  const fresh = L.queue.filter(w => !w.due).length;
  $("#stats").textContent = `${L.queue.length - fresh} fällig · ${fresh} neu`;
  if (!L.queue.length) {
    const tomorrow = S.words.filter(w => w.due && w.due <= day(1)).length;
    main.innerHTML = `${goalCard()}<section class="card center"><p class="word">¡Hecho!</p><p class="sub">Für heute bist du fertig. Morgen sind ${tomorrow} Wörter fällig.</p>
      ${S.words.some(w => !w.due) ? `<button type="button" id="more">10 weitere neue Wörter</button>` : ""}</section>`;
    $("#more")?.addEventListener("click", () => { S.learn.extra += 10; buildQueue(); render(); });
    return;
  }
  const w = L.queue[0], toDe = SET.direction === "es";
  const front = toDe ? [w.es, w.ex, "es"] : [w.de, w.exde, "de"], back = toDe ? [w.de, w.exde, "de"] : [w.es, w.ex, "es"];
  const tools = `<div class="btn-row"><button type="button" class="quiet" id="speak">${ic("speaker")}Anhören</button>${SR ? `<button type="button" class="quiet" id="say" aria-pressed="false">${ic("mic")}Aussprache üben</button>` : ""}</div>
    <p class="verdict" id="heard" hidden></p>`;
  const total = L.done + L.queue.length;
  main.innerHTML = `${goalCard()}<div class="stack"><span class="sub">Karte ${L.done + 1} von ${total}</span><span class="track"><i style="width:${L.done / total * 100}%"></i></span></div>
    <section class="card learn${L.shown ? " shown" : ""}" id="card">
    <span class="hint hint-l" aria-hidden="true">Nochmal</span><span class="hint hint-r" aria-hidden="true">Gut</span>
    ${w.topic ? `<div class="card-top">${pill(w.topic)}</div>` : ""}
    <p class="word" lang="${front[2]}">${esc(front[0])}</p>${front[1] ? `<p class="ex" lang="${front[2]}">${esc(front[1])}</p>` : ""}
    ${toDe ? tools : ""}
    ${L.shown ? `<hr><p class="de" lang="${back[2]}">${esc(back[0])}</p>${back[1] ? `<p class="sub" lang="${back[2]}">${esc(back[1])}</p>` : ""}${toDe ? "" : tools}
      <div class="grades">${["Nochmal", "Schwer", "Gut", "Leicht"].map((l, g) => `<button type="button" data-g="${g}">${l}<small>${label(next(w, g))}</small></button>`).join("")}</div>
      <p class="sub gesture">Wischen: ← Nochmal · Gut →</p>`
    : `<button type="button" class="primary wide" id="show">Antwort zeigen</button><p class="sub gesture">oder Karte antippen</p>`}
  </section>`;
  $("#speak")?.addEventListener("click", () => speak(w.ex ? `${w.es}. ${w.ex}` : w.es));
  $("#say")?.addEventListener("click", e => listen(e.currentTarget, alts => {
    const h = pickHeard(alts, w.es), ok = checkAnswer(h, w.es).ok, el = $("#heard");
    el.className = `verdict ${ok ? "ok" : "no"}`; el.hidden = false;
    el.innerHTML = ok ? `Gut ausgesprochen: <b lang="es">${esc(h)}</b>` : `Verstanden: <b lang="es">${esc(h)}</b>. Versuch es noch einmal.`;
  }));
  $("#show")?.addEventListener("click", reveal);
  for (const b of document.querySelectorAll("[data-g]")) b.addEventListener("click", () => grade(Number(b.dataset.g)));
  const card = $("#card");
  if (!L.shown) card.addEventListener("click", e => { if (!e.target.closest("button")) reveal(); });
  else swipeable(card, dir => grade(dir > 0 ? 2 : 0));
  ($("#show") || $("[data-g='2']")).focus({ preventScroll: true });
}

/**
 * Karte wischen: folgt dem Finger 1:1, entscheidet beim Loslassen nach der Stelle, an der die Karte
 * mit ihrem Schwung landen würde (wie beim Scrollen), fliegt dann hinaus oder federt zurück.
 */
function swipeable(card, onCommit) {
  let x0 = null, y0 = 0, dx = 0, hist = [], active = false;
  const hl = card.querySelector(".hint-l"), hr = card.querySelector(".hint-r");
  const paint = x => {
    card.style.transform = `translateX(${x}px) rotate(${reducedMotion() ? 0 : x / 25}deg)`;
    hr.style.opacity = Math.min(1, Math.max(0, x / 90)); hl.style.opacity = Math.min(1, Math.max(0, -x / 90));
  };
  const reset = () => { card.style.transform = ""; hl.style.opacity = hr.style.opacity = ""; };
  card.addEventListener("pointerdown", e => {
    if (e.button !== 0 || e.target.closest("button, a, input")) return;
    x0 = e.clientX; y0 = e.clientY; dx = 0; active = false; hist = [[e.timeStamp, e.clientX]];
  });
  card.addEventListener("pointermove", e => {
    if (x0 === null) return;
    const mx = e.clientX - x0, my = e.clientY - y0;
    if (!active) {
      if (Math.abs(my) > 10 && Math.abs(my) > Math.abs(mx)) { x0 = null; return; } // senkrecht: die Seite scrollt
      if (Math.abs(mx) < 10) return;                                                // erst ab 10 px entscheiden
      active = true; card.setPointerCapture(e.pointerId); card.classList.add("dragging");
    }
    dx = mx; hist.push([e.timeStamp, e.clientX]); if (hist.length > 6) hist.shift();
    paint(dx);
  });
  const end = cancel => () => {
    if (x0 === null) return;
    x0 = null;
    if (!active) return;
    card.classList.remove("dragging");
    const [t1, x1] = hist[0], [t2, x2] = hist.at(-1), v = t2 > t1 ? (x2 - x1) / (t2 - t1) * 1000 : 0; // px/s
    const landing = dx + v / 1000 * 0.998 / (1 - 0.998);
    const dir = !cancel && Math.abs(landing) > card.offsetWidth * 0.45 ? Math.sign(landing) : 0;
    const from = card.style.transform;
    if (dir) {
      card.animate([{ transform: from }, { transform: `translateX(${dir * innerWidth}px) rotate(${reducedMotion() ? 0 : dir * 12}deg)`, opacity: 0 }],
        { duration: reducedMotion() ? 1 : 220, easing: "cubic-bezier(.3,.7,.4,1)", fill: "forwards" }).finished.then(() => onCommit(dir));
    } else {
      reset();
      if (!reducedMotion()) card.animate([{ transform: from }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,.9,.3,1.15)" });
    }
  };
  card.addEventListener("pointerup", end(false));
  card.addEventListener("pointercancel", end(true));
}
const label = n => n.interval === 0 ? "gleich" : n.interval === 1 ? "1 Tag" : n.interval < 30 ? `${n.interval} Tage` : `${Math.round(n.interval / 30)} Mon.`;
function reveal() { S.learn.shown = true; render(); speak(S.learn.queue[0].es); }

async function grade(g) {
  const L = S.learn, w = L.queue[0], t = day();
  if (!w || L.busy) return;
  L.busy = true;
  for (const b of document.querySelectorAll("[data-g]")) b.disabled = true;
  const n = next(w, g), prev = { interval: w.interval, ease: w.ease, due: w.due, learned_on: w.learned_on };
  try {
    const saved = await updateWord(w.id, { ...n, due: day(n.interval), learned_on: w.learned_on || day() });
    Object.assign(w, saved);
  } catch (x) { L.busy = false; fail(x); render(); return; }
  L.busy = false;
  countCard();
  const again = n.interval === 0;
  toast(`${w.es}: ${["Nochmal", "Schwer", "Gut", "Leicht"][g]}`, { label: "Rückgängig", run: () => undoGrade(w, prev, t, !again) });
  L.queue.shift();
  if (again) L.queue.splice(Math.min(L.queue.length, 3), 0, w); // „Nochmal“: ein paar Karten später wieder
  else L.done++;
  L.shown = false; render();
}

// Bewertung zurücknehmen: alter Lernstand, Karte wieder vorn, Tageszähler eins zurück
async function undoGrade(w, prev, t, wasDone) {
  try { Object.assign(w, await updateWord(w.id, prev)); } catch (x) { return fail(x); }
  const L = S.learn;
  if (L) { const i = L.queue.indexOf(w); if (i >= 0) L.queue.splice(i, 1); L.queue.unshift(w); L.shown = false; if (wasDone && L.done) L.done--; }
  const a = S.activity.find(x => x.day === t);
  if (a?.cards > 0) { a.cards--; saveActivity(t, a.cards).catch(console.error); }
  if (view() === "lernen") render();
  toast("Rückgängig gemacht");
}

/* ---------- Blatt von unten (Handy) bzw. Dialog (Desktop) ---------- */
// Lässt sich am Griff nach unten wegziehen: folgt dem Finger, schließt, wenn es mit Schwung über ein Drittel hinaus landen würde.
function openSheet(html, bind) {
  const d = $("#sheet");
  d.innerHTML = `<div class="grab" aria-hidden="true"><i></i></div>${html}`;
  d.onclose = () => { d.innerHTML = ""; d.style.transform = ""; d.classList.remove("settled"); };
  // Einblenden nur einmal; danach bewegt nur noch der Finger das Blatt (sonst startet die CSS-Animation neu)
  d.addEventListener("animationend", () => d.classList.add("settled"), { once: true });
  d.setAttribute("aria-label", d.querySelector("h2")?.textContent || "");
  d.showModal();
  const g = d.querySelector(".grab");
  let y0 = null, dy = 0, hist = [];
  g.addEventListener("pointerdown", e => { for (const a of d.getAnimations()) a.finish(); d.classList.add("settled"); y0 = e.clientY; dy = 0; hist = [[e.timeStamp, e.clientY]]; g.setPointerCapture(e.pointerId); d.classList.add("dragging"); });
  g.addEventListener("pointermove", e => {
    if (y0 === null) return;
    const raw = e.clientY - y0;
    dy = raw > 0 ? raw : -(-raw * 40) / (40 + -raw); // nach oben nur mit Widerstand
    hist.push([e.timeStamp, e.clientY]); if (hist.length > 6) hist.shift();
    d.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (y0 === null) return;
    y0 = null; d.classList.remove("dragging");
    const [t1, a] = hist[0], [t2, b] = hist.at(-1), v = t2 > t1 ? (b - a) / (t2 - t1) * 1000 : 0;
    if (dy + v / 1000 * 0.998 / 0.002 > d.offsetHeight / 3) {
      d.animate([{ transform: `translateY(${dy}px)` }, { transform: "translateY(100%)" }], { duration: reducedMotion() ? 1 : 200, easing: "ease-in" }).finished.then(() => d.close());
    } else {
      const from = d.style.transform; d.style.transform = "";
      if (!reducedMotion()) d.animate([{ transform: from }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.9,.3,1)" });
    }
  };
  g.addEventListener("pointerup", end); g.addEventListener("pointercancel", end);
  bind(d);
  return d;
}

function openSettings() {
  const s = SET, vib = "vibrate" in navigator;
  openSheet(`<form id="setform"><h2>Einstellungen</h2>
    ${S.email ? `<div class="account"><span class="avatar" aria-hidden="true">${esc(S.email[0].toUpperCase())}</span><p class="sub">Angemeldet als <br><b id="who">${esc(S.email)}</b></p><button type="button" class="danger" id="logout">Abmelden</button></div><hr>` : ""}
    <label class="row-switch">${ic("moon")}<span>Dunkelmodus</span><button type="button" role="switch" id="theme" aria-checked="${isDark()}" aria-label="Dunkelmodus"></button></label>
    <p class="sub">Die folgenden Einstellungen gelten nur auf diesem Gerät.</p>
    <div class="grid">
      <label class="f">Tagesziel (Karten)<input id="s-goal" type="number" inputmode="numeric" min="1" max="500" value="${s.goal}"></label>
      <label class="f">Neue Wörter pro Tag<input id="s-new" type="number" inputmode="numeric" min="0" max="100" value="${s.newPerDay}"></label>
      <label class="f">Lernkarte zeigt zuerst<select id="s-dir"><option value="es" ${s.direction === "es" ? "selected" : ""}>Spanisch → Deutsch</option><option value="de" ${s.direction === "de" ? "selected" : ""}>Deutsch → Spanisch</option></select></label>
      <label class="f">Stimme<select id="s-voice">${Object.entries(VOICES).map(([k, v]) => `<option value="${k}" ${s.voice === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
      <label class="f">Sprechtempo: <output id="s-rate-out">${s.rate.toLocaleString("de-DE")}×</output><input id="s-rate" type="range" min="0.5" max="1.5" step="0.1" value="${s.rate}"></label>
    </div>
    <label class="check"><input type="checkbox" id="s-auto" ${s.autoNext ? "checked" : ""}> Im Test bei richtiger Antwort automatisch weiter</label>
    ${vib ? `<label class="check"><input type="checkbox" id="s-vib" ${s.vibrate ? "checked" : ""}> Kurz vibrieren bei richtig und falsch</label>` : ""}
    <div class="actions"><button type="button" id="s-test">Stimme anhören</button><button type="submit" class="primary">Fertig</button></div>
  </form>`, d => {
    $("#logout")?.addEventListener("click", () => { d.close(); sb.auth.signOut(); });
    $("#theme").addEventListener("click", () => { localStorage.setItem("theme", isDark() ? "light" : "dark"); applyTheme(); syncSwitch(); });
    const read = () => ({ goal: $("#s-goal").value, newPerDay: $("#s-new").value, direction: $("#s-dir").value, voice: $("#s-voice").value,
      rate: $("#s-rate").value, autoNext: $("#s-auto").checked, vibrate: vib ? $("#s-vib").checked : SET.vibrate });
    const form = d.querySelector("#setform");
    form.addEventListener("input", () => { SET = saveSettings(localStorage, read()); $("#s-rate-out").textContent = `${SET.rate.toLocaleString("de-DE")}×`; });
    $("#s-test").addEventListener("click", () => speak("Hola, ¿qué tal? Me gusta aprender español."));
    form.addEventListener("submit", e => { e.preventDefault(); SET = saveSettings(localStorage, read()); d.close(); S.learn = null; render(); });
  });
}
$("#settings").addEventListener("click", openSettings);

/* ---------- Sonderzeichen für Eingabefelder ---------- */
const charsBar = () => `<div class="chars" role="group" aria-label="Sonderzeichen">${["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"].map(c => `<button type="button" data-ch="${c}">${c}</button>`).join("")}</div>`;
function bindChars(input) {
  for (const b of document.querySelectorAll("[data-ch]")) {
    b.addEventListener("mousedown", e => e.preventDefault()); // Fokus (und Handy-Tastatur) bleibt im Feld
    b.addEventListener("click", () => { input.setRangeText(b.dataset.ch, input.selectionStart, input.selectionEnd, "end"); input.focus(); });
  }
}
// Nach richtiger Antwort von selbst weiter (Einstellung „Im Test automatisch weiter“)
let autoT;
function autoNext(form, still) {
  clearTimeout(autoT);
  if (SET.autoNext) autoT = setTimeout(() => still() && form.isConnected && form.requestSubmit(), 1200);
}

/* ---------- Test ---------- */
const TEST_SIZE = 15;
function viewTest() {
  const main = $("main"), T = S.test;
  $("#stats").textContent = `${S.tests.length} ${S.tests.length === 1 ? "Test" : "Tests"}`;
  if (!S.words.length) return emptyWords(main);
  if (!T) {
    const ts = topics(), pool = S.topic ? S.words.filter(x => x.topic === S.topic) : S.words;
    main.innerHTML = `<section class="card"><h2>Vokabeltest</h2>
      <p class="sub">${Math.min(TEST_SIZE, pool.length)} Wörter, Deutsch → Spanisch. Du tippst oder sprichst das spanische Wort; Artikel, Groß- und Kleinschreibung zählen nicht. Zuerst kommen die Wörter, die dir schwerfallen.</p>
      ${ts.length ? `<label class="f">Thema<select id="topic"><option value="">Alle Themen (${S.words.length})</option>${ts.map(t => `<option value="${esc(t)}" ${t === S.topic ? "selected" : ""}>${topicStyle(t)[0]} ${esc(t)} (${S.words.filter(x => x.topic === t).length})</option>`).join("")}</select></label>` : ""}
      <button type="button" class="primary wide" id="start" ${pool.length ? "" : "disabled"}>Test starten</button></section>${stats()}`;
    $("#topic")?.addEventListener("change", e => { S.topic = e.target.value; render(); });
    $("#start").addEventListener("click", () => { S.test = { list: pickTest(pool, S.tests, TEST_SIZE), i: 0, answers: [], checked: null }; render(); });
    return;
  }
  if (T.done) return result(main, T);
  const w = T.list[T.i], c = T.checked;
  main.innerHTML = `<section class="card">
    <p class="sub">Frage ${T.i + 1} von ${T.list.length}</p>
    <div class="track"><i style="width:${T.i / T.list.length * 100}%"></i></div>
    <p class="de big">${esc(w.de)}</p>
    <form id="answer" autocomplete="off">
      <label class="f" for="given">Auf Spanisch${SR && !c ? " – tippen oder sprechen" : ""}</label>
      <div class="answer-row"><input id="given" lang="es" autocapitalize="off" autocorrect="off" spellcheck="false" ${c ? "readonly" : ""} value="${esc(c?.given || "")}">
        ${SR && !c ? `<button type="button" class="mic" id="mic" aria-label="Antwort sprechen" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button>` : ""}</div>
      ${c ? "" : charsBar()}
      ${c ? `<p class="verdict ${c.ok ? "ok" : "no"}">${c.other ? `Auch richtig: <b lang="es">${esc(c.other)}</b> hat dieselbe Bedeutung. Gesucht war: `
        : c.ok ? (c.accent ? "Richtig, achte auf die Akzente: " : "Richtig: ") : "Leider falsch. Richtig: "}<b lang="es">${esc(w.es)}</b></p>` : ""}
      <button type="submit" class="primary wide">${c ? (T.i + 1 < T.list.length ? "Weiter" : "Ergebnis ansehen") : "Prüfen"}</button>
    </form>
    <button type="button" class="quiet" id="quit">Test abbrechen</button></section>`;
  const inp = $("#given");
  $("#answer").addEventListener("submit", async e => {
    e.preventDefault();
    if (!T.checked) {
      const r = checkTest(inp.value, w, S.words);
      T.checked = { given: inp.value.trim(), ...r };
      T.answers.push({ word_id: w.id, es: w.es, de: w.de, given: T.checked.given, ok: r.ok, accent: r.accent });
      if (r.ok) speak(w.es);
      buzz(r.ok);
      render();
      if (r.ok && !r.accent && !r.other) autoNext($("#answer"), () => S.test === T && T.checked && T.list[T.i] === w);
      return;
    }
    clearTimeout(autoT);
    const checked = T.checked;
    T.checked = null;
    if (++T.i < T.list.length) return render();
    try { S.tests.push(await addTest(T.answers)); T.done = true; render(); }
    catch (x) { T.i--; T.checked = checked; fail(x); } // Antworten bleiben; „Ergebnis ansehen“ versucht es erneut, ohne die letzte Antwort doppelt zu zählen
  });
  $("#mic")?.addEventListener("click", e => listen(e.currentTarget, alts => {
    if (S.test !== T || T.checked || T.list[T.i] !== w) return; // Frage schon geprüft oder gewechselt
    inp.value = pickHeard(alts, a => checkTest(a, w, S.words).ok); $("#answer").requestSubmit();
  }));
  inp.addEventListener("input", () => stopListening()); // wer tippt, will nicht mehr sprechen
  $("#quit").addEventListener("click", () => { clearTimeout(autoT); stopListening(); S.test = null; render(); });
  if (!c) bindChars(inp);
  (c ? $("#answer button") : inp).focus();
}

// Spracherkennung (Chrome, Edge, Safari); fehlt sie, gibt es nur das Eintippen.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
// Zuhören abbrechen; rec sofort leeren, damit ein noch unterwegs befindliches Ergebnis verworfen wird
function stopListening() { const r = rec; rec = null; r?.abort(); }
function listen(btn, done) {
  if (rec) return rec.stop(); // zweites Tippen beendet das Zuhören
  const r = rec = new SR();
  rec.lang = SET.voice; rec.maxAlternatives = 5; rec.interimResults = false;
  btn.setAttribute("aria-pressed", "true");
  rec.onresult = e => rec === r && done([...e.results[0]].map(a => a.transcript)); // nur die laufende Erkennung zählt
  rec.onerror = e => e.error !== "aborted" && toast(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Bitte erlaube der Seite den Zugriff aufs Mikrofon."
    : e.error === "no-speech" ? "Nichts gehört. Tippe aufs Mikrofon und sprich das Wort."
    : "Die Spracherkennung klappt gerade nicht. Tipp die Antwort ein.");
  rec.onend = () => { if (rec === r) rec = null; btn.setAttribute("aria-pressed", "false"); };
  try { rec.start(); } catch (x) { rec = null; btn.setAttribute("aria-pressed", "false"); fail(x); }
}

// Ring, der sich bis zur Prozentzahl füllt; bei 100 % ein kurzer Jubel (nicht bei „Bewegung reduzieren“)
function ring(pct) {
  const party = pct === 100 && !reducedMotion()
    ? `<div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--a:${i * 20}deg;--d:${70 + (i % 3) * 22}px;--c:${["var(--red)", "var(--sun)", "var(--ok)", "var(--blue)"][i % 4]}"></i>`).join("")}</div>` : "";
  return `<div class="ring" style="--p:${pct}"><svg viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--red)"/><stop offset="1" stop-color="var(--sun)"/></linearGradient></defs>
    <circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52" pathLength="100"/></svg><span><b>${pct} %</b><small>richtig</small></span>${party}</div>`;
}

function result(main, T) {
  const right = T.answers.filter(a => a.ok).length, wrong = T.answers.filter(a => !a.ok);
  main.innerHTML = `<section class="card center"><p class="sub">Ergebnis</p>
      ${ring(Math.round(right / T.answers.length * 100))}<p class="word">${right} von ${T.answers.length}</p>
      <button type="button" class="primary wide" id="again">Neuer Test</button></section>
    ${wrong.length ? `<section class="card"><h3>Diese Wörter übst du noch</h3><ul class="rows">${wrong.map(a => `<li><span><b lang="es">${esc(a.es)}</b> · ${esc(a.de)}</span><span class="sub">${a.given ? `du: ${esc(a.given)}` : "keine Antwort"}</span></li>`).join("")}</ul></section>` : ""}
    ${stats()}`;
  $("#again").addEventListener("click", () => { S.test = null; render(); });
}

// Statistik über alle Tests: Verlauf der letzten 10 und die häufigsten Fehler
function stats() {
  if (!S.tests.length) return "";
  const pct = t => Math.round(t.answers.filter(a => a.ok).length / t.answers.length * 100);
  const last = S.tests.slice(-10);
  const avg = Math.round(S.tests.reduce((s, t) => s + pct(t), 0) / S.tests.length);
  const st = wordStats(S.tests), info = new Map();
  for (const t of S.tests) for (const a of t.answers) info.set(a.word_id, a); // neuester Stand von es/de
  const hard = [...st].filter(([, s]) => s.wrong).sort((a, b) => b[1].wrong - a[1].wrong || b[1].wrong / b[1].tested - a[1].wrong / a[1].tested).slice(0, 5);
  const when = iso => new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  return `<section class="card"><h3>Statistik</h3>
    <p class="sub">${S.tests.length} ${S.tests.length === 1 ? "Test" : "Tests"} · im Schnitt ${avg} % richtig</p>
    <ul class="bars">${last.map(t => `<li><span class="sub">${when(t.at)}</span><span class="track"><i style="width:${pct(t)}%"></i></span><b>${pct(t)} %</b></li>`).join("")}</ul>
    ${hard.length ? `<h3>Häufigste Fehler</h3><ul class="rows">${hard.map(([id, s]) => `<li><span><b lang="es">${esc(info.get(id).es)}</b> · ${esc(info.get(id).de)}</span><span class="sub">${s.wrong} von ${s.tested} falsch</span></li>`).join("")}</ul>` : ""}
  </section>`;
}

/* ---------- Vokabeln ---------- */
const topics = () => [...new Set(S.words.map(w => w.topic).filter(Boolean))].sort((a, b) => a.localeCompare(b, "de"));
// shortcut: gelöschte Startpaket-Wörter werden wieder angeboten; falls das stört, Auswahl "nicht mehr anbieten" merken
const missingBasis = () => { const have = new Set(S.words.map(w => w.es)); return BASIS.filter(r => !have.has(r[0])); };
async function addBasis(rows, btn) {
  btn.disabled = true;
  try {
    S.words.push(...await addWords(rows.map(([es, de, ex, exde, topic]) => ({ es, de, ex, exde, topic, source: "basis" }))));
    S.learn = null; toast(`${rows.length} Wörter übernommen`); render();
  } catch (x) { btn.disabled = false; fail(x); }
}
function download(name, text) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" })), download: name });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const exportWords = () => download(`vokabeln-${day()}.csv`, toCsv([["Spanisch", "Deutsch", "Beispielsatz", "Übersetzung", "Thema", "Herkunft", "Abstand (Tage)", "Nächste Wiederholung", "Angelegt"],
  ...S.words.map(w => [w.es, w.de, w.ex, w.exde, w.topic, w.source === "basis" ? "Startpaket" : "eigene", w.interval, w.due, w.created_at?.slice(0, 10)])]));
const exportTests = () => download(`tests-${day()}.csv`, toCsv([["Datum", "Spanisch", "Deutsch", "Deine Antwort", "Richtig"],
  ...S.tests.flatMap(t => t.answers.map(a => [new Date(t.at).toLocaleString("de-DE"), a.es, a.de, a.given, a.ok ? "ja" : "nein"]))]));

function emptyWords(main) {
  $("#stats").textContent = "";
  main.innerHTML = `<section class="card center"><h2>Noch keine Vokabeln</h2>
    <p class="sub">Übernimm das Startpaket mit ${BASIS.length} Wörtern oder trag unter „Vokabeln“ deine eigenen ein.</p>
    <button type="button" class="primary wide" id="basis">Startpaket übernehmen</button></section>`;
  $("#basis").addEventListener("click", e => addBasis(BASIS, e.target));
}

const wordFields = (w, p = "") => `<div class="grid">
    <label class="f">Spanisch<input id="${p}es" lang="es" required maxlength="120" autocapitalize="off" spellcheck="false" placeholder="z. B. la manzana" value="${esc(w?.es)}"></label>
    <label class="f">Deutsch<input id="${p}de" required maxlength="200" placeholder="z. B. der Apfel" value="${esc(w?.de)}"></label>
    <label class="f">Beispielsatz (optional)<input id="${p}ex" lang="es" maxlength="300" placeholder="z. B. Como una manzana." value="${esc(w?.ex)}"></label>
    <label class="f">Übersetzung (optional)<input id="${p}exde" maxlength="300" placeholder="z. B. Ich esse einen Apfel." value="${esc(w?.exde)}"></label>
    <label class="f">Thema (optional)<input id="${p}topic" maxlength="40" list="topics" placeholder="z. B. Essen & Trinken" value="${esc(w?.topic)}"></label>
  </div>`;
// Zeile aus dem Formular lesen und auf Dubletten prüfen; null, wenn es die Vokabel schon gibt (Fehler steht dann in errEl)
function readWord(p, w, errEl) {
  const val = id => $("#" + p + id).value.trim().replace(/\s+/g, " ");
  const row = { es: val("es"), de: val("de"), ex: val("ex") || null, exde: val("exde") || null, topic: val("topic") || null };
  errEl.hidden = true;
  if (S.words.some(x => x !== w && x.es === row.es && x.de === row.de)) { errEl.textContent = `„${row.es}“ mit dieser Bedeutung steht schon in deiner Liste.`; errEl.hidden = false; return null; }
  return row;
}
function editWord(w) {
  openSheet(`<form id="eform" autocomplete="off"><h2>Vokabel ändern</h2>${wordFields(w, "e-")}
      <p class="err" id="e-err" hidden></p>
      <div class="actions"><button type="button" class="danger" id="del">Löschen</button><button type="button" id="cancel">Abbrechen</button><button type="submit" class="primary">Ändern</button></div></form>`, d => {
    const form = d.querySelector("#eform");
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const row = readWord("e-", w, $("#e-err")); if (!row) return;
      const btn = form.querySelector("[type=submit]"); btn.disabled = true;
      try { Object.assign(w, await updateWord(w.id, row)); d.close(); S.learn = null; toast("Geändert"); render(); }
      catch (x) { btn.disabled = false; fail(x); }
    });
    $("#cancel").addEventListener("click", () => d.close());
    $("#del").addEventListener("click", async () => {
      if (!confirm(`„${w.es}“ löschen? Der Lernstand dieses Worts geht verloren.`)) return;
      try { await deleteWord(w.id); S.words = S.words.filter(x => x !== w); d.close(); S.learn = null; toast("Gelöscht"); render(); }
      catch (x) { fail(x); }
    });
  });
}

function viewWords() {
  const main = $("main");
  $("#stats").textContent = `${S.words.length} Wörter`;
  const q = S.filter.toLowerCase();
  const ts = topics();
  if (S.topicFilter && !ts.includes(S.topicFilter)) S.topicFilter = "";
  const list = S.words.filter(x => (!S.topicFilter || x.topic === S.topicFilter) && (!q || [x.es, x.de, x.topic].some(f => f?.toLowerCase().includes(q)))).slice().reverse();
  const missing = S.words.length ? missingBasis() : [];
  main.innerHTML = `<form class="card" id="wform" autocomplete="off">
      <h2>Neue Vokabel</h2>
      ${wordFields()}
      <datalist id="topics">${topics().map(t => `<option value="${esc(t)}">`).join("")}</datalist>
      <p class="sub">Mehrere richtige Antworten trennst du mit Komma, z. B. „el niño, la niña“.</p>
      <p class="err" id="err" hidden></p>
      <div class="actions"><button type="submit" class="primary">Speichern</button></div>
    </form>
    <details class="card bulk" id="bulkbox" ${S.bulkOpen ? "open" : ""}><summary>Mehrere auf einmal einfügen</summary>
      <p class="sub">Eine Vokabel pro Zeile: <i>Spanisch; Deutsch; Beispielsatz; Übersetzung; Thema</i>. Nur die ersten beiden sind Pflicht. Aus einer Tabelle kopierte Spalten gehen auch.</p>
      <textarea id="bulk" rows="6" lang="es" autocapitalize="off" spellcheck="false" aria-label="Vokabeln, eine pro Zeile" placeholder="la manzana; der Apfel&#10;el queso; der Käse; Me gusta el queso.; Ich mag Käse.; Essen &amp; Trinken"></textarea>
      <p class="err" id="bulk-err" hidden></p>
      <button type="button" class="primary" id="bulk-add">Übernehmen</button></details>
    <section class="card">${ts.length ? `<div class="chips topics" role="group" aria-label="Nach Thema filtern">
        <button type="button" class="chip" data-topic="" aria-pressed="${!S.topicFilter}">Alle <small>${S.words.length}</small></button>
        ${ts.map(t => `<button type="button" class="chip" data-topic="${esc(t)}" aria-pressed="${S.topicFilter === t}" style="--c:${topicStyle(t)[1]}">${emo(t)}${esc(t)} <small>${S.words.filter(x => x.topic === t).length}</small></button>`).join("")}</div>` : ""}
      <input id="filter" type="search" placeholder="In ${S.words.length} Wörtern suchen" value="${esc(S.filter)}" aria-label="Vokabeln durchsuchen">
      ${S.words.length ? "" : `<p class="sub">Noch keine Vokabeln. <button type="button" class="link" id="basis">Startpaket mit ${BASIS.length} Wörtern übernehmen</button></p>`}
      ${missing.length ? `<p class="sub"><button type="button" class="link" id="basis-more">${missing.length} neue ${missing.length === 1 ? "Wort" : "Wörter"} aus dem Startpaket übernehmen</button></p>` : ""}
      <ul class="rows" id="list">${list.map(x => `<li><button type="button" class="row" data-id="${x.id}"><span><b lang="es">${esc(x.es)}</b> · ${esc(x.de)}</span>${x.topic ? pill(x.topic) : `<span class="sub">${x.source === "basis" ? "Startpaket" : "eigene"}</span>`}</button></li>`).join("")}</ul>
      ${list.length ? "" : S.words.length ? `<p class="sub">Keine Vokabel passt.</p>` : ""}</section>
    <section class="card"><h3>Sicherung</h3><p class="sub">Deine Daten als CSV-Datei, z. B. für Excel.</p>
      <div class="btn-row"><button type="button" id="csv-words" ${S.words.length ? "" : "disabled"}>Vokabeln als CSV</button><button type="button" id="csv-tests" ${S.tests.length ? "" : "disabled"}>Testergebnisse als CSV</button></div></section>`;

  const form = $("#wform");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const row = readWord("", null, $("#err")); if (!row) return;
    const btn = form.querySelector("[type=submit]"); btn.disabled = true;
    try { S.words.push(...await addWords([row])); toast(`Gespeichert: ${row.es}`); S.learn = null; render(); $("#es").focus(); } // gleich das nächste Wort
    catch (x) { btn.disabled = false; fail(x); }
  });
  $("#filter").addEventListener("input", e => {
    S.filter = e.target.value; const pos = e.target.selectionStart;
    render(); const f = $("#filter"); f.focus(); f.setSelectionRange(pos, pos);
  });
  $("#list").addEventListener("click", e => {
    const b = e.target.closest("[data-id]"); if (!b) return;
    editWord(S.words.find(x => x.id === Number(b.dataset.id)));
  });
  for (const b of document.querySelectorAll("[data-topic]")) b.addEventListener("click", () => { S.topicFilter = b.dataset.topic; render(); });
  $("#basis")?.addEventListener("click", () => emptyWords(main));
  $("#basis-more")?.addEventListener("click", e => addBasis(missing, e.target));
  $("#bulkbox").addEventListener("toggle", e => { S.bulkOpen = e.target.open; });
  $("#bulk-add").addEventListener("click", async e => {
    const { rows, errors } = parseBulk($("#bulk").value), el = $("#bulk-err");
    el.hidden = true;
    if (errors.length) { el.textContent = `Zeile ${errors.join(", ")}: Spanisch und Deutsch sind Pflicht, getrennt durch ; oder Tab.`; el.hidden = false; return; }
    const seen = new Set(S.words.map(x => x.es + "\u0000" + x.de));
    const fresh = rows.filter(r => { const k = r.es + "\u0000" + r.de; return !seen.has(k) && seen.add(k); });
    if (!fresh.length) { el.textContent = rows.length ? "Diese Vokabeln stehen alle schon in deiner Liste." : "Füge zuerst Vokabeln ein, eine pro Zeile."; el.hidden = false; return; }
    e.target.disabled = true;
    try {
      S.words.push(...await addWords(fresh)); S.learn = null; S.bulkOpen = false;
      toast(`${fresh.length} ${fresh.length === 1 ? "Vokabel" : "Vokabeln"} übernommen${rows.length > fresh.length ? `, ${rows.length - fresh.length} ${rows.length - fresh.length === 1 ? "war" : "waren"} schon da` : ""}`); render();
    } catch (x) { e.target.disabled = false; fail(x); }
  });
  $("#csv-words").addEventListener("click", exportWords);
  $("#csv-tests").addEventListener("click", exportTests);
  if (!q) $("#es").focus();
}

/* ---------- Verben ---------- */
// Abweichung von der Regel in der gewählten Zeit (Futur mit "ir a" ist immer regelmäßig)
const irregularIn = (v, tense) => tense === "praesens" ? v.irregular : tense === "perfekt" && participleIrregular(v.inf);

function viewVerbs() {
  const main = $("main"), q = S.verbQ.toLowerCase(), T = S.tense;
  $("#stats").textContent = `${VERBS.length} Verben`;
  main.innerHTML = "";
  if (lookup(main, "verben")) return;
  const list = VERBS.filter(v => (S.verbKind === "alle" || (S.verbKind === "unregelmäßig") === irregularIn(v, T)) && (!q || v.inf.includes(q) || v.de.toLowerCase().includes(q)));
  const model = ["hablar", "comer", "vivir"].map(inf => regular(inf).map(f => [inf.slice(0, -2), f.slice(inf.length - 2)]));
  const chip = (attr, k, label, on) => `<button type="button" class="chip" ${attr}="${k}" aria-pressed="${on}">${label}</button>`;
  const intro = {
    praesens: `<p class="sub">Regelmäßige Verben: Endung -ar, -er oder -ir abschneiden und die Endung der Person anhängen.</p>
      <table class="conj"><thead><tr><th></th><th>-ar · hablar</th><th>-er · comer</th><th>-ir · vivir</th></tr></thead>
      <tbody>${PERSONS.map((p, i) => `<tr><th>${p.split(" / ")[0]}</th>${model.map(m => `<td lang="es">${m[i][0]}<b>${m[i][1]}</b></td>`).join("")}</tr>`).join("")}</tbody></table>`,
    perfekt: `<p class="sub">Perfekt (<i>ich habe gesprochen</i>): Form von <b lang="es">haber</b> + Partizip. Partizip: -ar → <b lang="es">-ado</b>, -er/-ir → <b lang="es">-ido</b>. Markiert sind die unregelmäßigen Partizipien.</p>
      <table class="conj"><tbody>${PERSONS.map((p, i) => `<tr><th>${p.split(" / ")[0]}</th><td lang="es"><b>${["he", "has", "ha", "hemos", "habéis", "han"][i]}</b> hablado</td></tr>`).join("")}</tbody></table>`,
    futur: `<p class="sub">Nahe Zukunft (<i>ich werde sprechen</i>): Form von <b lang="es">ir</b> + <b lang="es">a</b> + Infinitiv. Gilt für alle Verben gleich.</p>
      <table class="conj"><tbody>${PERSONS.map((p, i) => `<tr><th>${p.split(" / ")[0]}</th><td lang="es"><b>${["voy", "vas", "va", "vamos", "vais", "van"][i]} a</b> hablar</td></tr>`).join("")}</tbody></table>`,
  }[T];
  main.insertAdjacentHTML("beforeend", `<div class="filters">${Object.entries(TENSES).map(([k, l]) => chip("data-tense", k, l, k === T)).join("")}</div>
    <section class="card"><h2>${TENSES[T]}</h2>${intro}
      <button type="button" class="primary wide" id="vstart">Verbtest starten · ${QUIZ_SIZE} Fragen</button></section>
    <div class="filters"><input id="vq" type="search" placeholder="Verb suchen" value="${esc(S.verbQ)}" aria-label="Verben durchsuchen">${["alle", "unregelmäßig", "regelmäßig"].map(k => chip("data-kind", k, k[0].toUpperCase() + k.slice(1), S.verbKind === k)).join("")}</div>
    ${list.map(v => {
      const forms = conjugate(v, T), reg = T === "praesens" ? regular(v.inf) : forms, irr = irregularIn(v, T);
      return `<details class="card verb"><summary><span><b lang="es">${esc(v.inf)}</b> · ${esc(v.de)}</span>${irr ? `<span class="tag">unregelmäßig</span>` : ""}</summary>
        <table class="conj"><tbody>${forms.map((f, i) => `<tr><th lang="es">${PERSONS[i]}<small>${PERSONS_DE[i]}</small></th><td lang="es">${(T === "praesens" ? f !== reg[i] : irr) ? `<mark>${esc(f)}</mark>` : esc(f)}</td></tr>`).join("")}</tbody></table>
        ${T === "praesens" && v.note ? `<p class="sub">${esc(v.note)}</p>` : ""}
        ${T === "praesens" && v.ex ? `<p lang="es"><b>${esc(v.ex[0])}</b></p><p class="sub">${esc(v.ex[1])}</p>` : ""}
        <button type="button" class="quiet" data-say="${esc(forms.join(", "))}">${ic("speaker")}Anhören</button></details>`;
    }).join("") || `<section class="card"><p class="sub">Kein Verb gefunden.</p></section>`}
    ${T === "futur" ? "" : `<p class="sub">Markiert: weicht von der Regel ab.</p>`}`);
  $("#vq").addEventListener("input", e => {
    S.verbQ = e.target.value; const pos = e.target.selectionStart;
    render(); const f = $("#vq"); f.focus(); f.setSelectionRange(pos, pos);
  });
  for (const b of document.querySelectorAll("[data-kind]")) b.addEventListener("click", () => { S.verbKind = b.dataset.kind; render(); });
  for (const b of document.querySelectorAll("[data-tense]")) b.addEventListener("click", () => { S.tense = b.dataset.tense; render(); });
  bindSay();
  $("#vstart").addEventListener("click", () => startQuiz({ view: "verben", name: "Verbtest", title: `Verbtest · ${TENSES[T]}`, label: "Form auf Spanisch", back: "Zurück zu den Verben",
    make: () => { const q = verbQuestion([T]); return { prompt: `${q.inf} · ${PERSONS[q.p]}`, promptLang: "es", sub: `${q.de} · ${PERSONS_DE[q.p]}`, answer: q.answer, say: q.answer }; } }));
}

/* ---------- Kleines Quiz (Verben, Zahlen, Zeiten): 10 Fragen, eintippen, wird nicht gespeichert ---------- */
const QUIZ_SIZE = 10;
// spec: { view, name, title, label, back, make: () => Frage } ; Frage: { prompt, promptLang?, sub, answer, show?, say }
function startQuiz(spec) { S.quiz = { ...spec, qs: Array.from({ length: QUIZ_SIZE }, spec.make), i: 0, right: 0, checked: null }; render(); scrollTo(0, 0); }

function quiz(main) {
  const V = S.quiz;
  if (V.i >= V.qs.length) {
    main.innerHTML = `<section class="card center"><p class="sub">${esc(V.title)}</p>
      ${ring(Math.round(V.right / V.qs.length * 100))}<p class="word">${V.right} von ${V.qs.length}</p>
      <button type="button" class="primary wide" id="vagain">Neuer ${esc(V.name)}</button><button type="button" class="quiet" id="vquit">${esc(V.back)}</button></section>`;
    $("#vagain").addEventListener("click", () => startQuiz(V));
    $("#vquit").addEventListener("click", () => { S.quiz = null; render(); });
    return;
  }
  const q = V.qs[V.i], c = V.checked;
  main.innerHTML = `<section class="card">
    <p class="sub">${esc(V.title)} · Frage ${V.i + 1} von ${V.qs.length}</p>
    <div class="track"><i style="width:${V.i / V.qs.length * 100}%"></i></div>
    <p class="de big"${q.promptLang ? ` lang="${q.promptLang}"` : ""}>${esc(q.prompt)}</p>
    <p class="sub">${esc(q.sub)}</p>
    <form id="vanswer" autocomplete="off">
      <label class="f">${esc(V.label)}<input id="vgiven" lang="es" autocapitalize="off" autocorrect="off" spellcheck="false" ${c ? "readonly" : ""} value="${esc(c?.given || "")}"></label>
      ${c ? "" : charsBar()}
      ${c ? `<p class="verdict ${c.ok ? "ok" : "no"}">${c.ok ? (c.accent ? "Richtig, achte auf die Akzente: " : "Richtig: ") : "Leider falsch. Richtig: "}<b lang="es">${esc(q.show || q.answer)}</b></p>` : ""}
      <button type="submit" class="primary wide">${c ? (V.i + 1 < V.qs.length ? "Weiter" : "Ergebnis ansehen") : "Prüfen"}</button>
    </form>
    <button type="button" class="quiet" id="vquit">${esc(V.name)} beenden</button></section>`;
  const inp = $("#vgiven");
  $("#vanswer").addEventListener("submit", e => {
    e.preventDefault();
    if (!V.checked) {
      const r = checkAnswer(inp.value, q.answer); V.checked = { given: inp.value.trim(), ...r };
      if (r.ok) { V.right++; speak(q.say); }
      buzz(r.ok); render();
      if (r.ok && !r.accent) autoNext($("#vanswer"), () => S.quiz === V && V.checked && V.qs[V.i] === q);
      return;
    }
    clearTimeout(autoT); V.checked = null; V.i++;
    render();
  });
  $("#vquit").addEventListener("click", () => { clearTimeout(autoT); S.quiz = null; render(); });
  if (!c) bindChars(inp);
  (c ? $("#vanswer button") : inp).focus();
}

// Umschalter Verben | Zahlen | Zeiten; ein laufendes Quiz gehört zu seiner Ansicht
function lookup(main, v) {
  if (S.quiz && S.quiz.view !== v) S.quiz = null;
  if (S.quiz) { quiz(main); return true; }
  main.insertAdjacentHTML("afterbegin", `<div class="seg" role="navigation" aria-label="Nachschlagen">${LOOKUP.map(k => `<a href="#${k}" aria-current="${k === v ? "page" : "false"}">${k[0].toUpperCase() + k.slice(1)}</a>`).join("")}</div>`);
  return false;
}
const sayRow = (es, de, extra = "") => `<tr><th lang="es"><button type="button" class="say" data-say="${esc(es)}">${esc(es)}</button></th><td>${esc(de)}</td>${extra ? `<td class="sub">${esc(extra)}</td>` : ""}</tr>`;
const hintList = items => `<ul class="hints">${items.map(h => `<li>${h}</li>`).join("")}</ul>`;
const bindSay = () => { for (const b of document.querySelectorAll("[data-say]")) b.addEventListener("click", () => speak(b.dataset.say)); };

/* ---------- Zahlen ---------- */
function viewNumbers() {
  const main = $("main");
  $("#stats").textContent = "Zahlen 0–100";
  main.innerHTML = "";
  if (lookup(main, "zahlen")) return;
  main.insertAdjacentHTML("beforeend", `<section class="card"><h2>Zahlen 0–100</h2>
      <p class="sub">Antippen liest die Zahl vor. Farbig: Zahlen mit eigener Regel, siehe Hinweise.</p>
      <button type="button" class="primary wide" id="qstart">Zahlentest starten · ${QUIZ_SIZE} Fragen</button></section>
    <section class="card"><div class="numgrid">${Array.from({ length: 101 }, (_, n) => { const note = numberNote(n);
      return `<button type="button" class="num${note ? " special" : ""}" data-say="${numberWord(n)}"${note ? ` title="${note}"` : ""}><b>${n}</b><span lang="es">${numberWord(n)}</span></button>`; }).join("")}</div>
      <p class="sub legend-num"><i class="num special"></i> eigene Regel: 0–15 eigene Wörter, 16–19 und 21–29 ein Wort, 100 = cien</p></section>
    <section class="card"><h3>Darauf musst du achten</h3><dl class="rules">${NUMBER_HINTS.map(([t, x]) => `<dt>${t}</dt><dd>${x}</dd>`).join("")}</dl></section>
    <section class="card"><h3>Ordnungszahlen 1.–10.</h3><table class="conj"><tbody>${ORDINALS.map(([n, es, note]) => sayRow(es, n, note)).join("")}</tbody></table></section>`);
  bindSay();
  $("#qstart").addEventListener("click", () => startQuiz({ view: "zahlen", name: "Zahlentest", title: "Zahlentest", label: "Als Wort auf Spanisch", back: "Zurück zu den Zahlen", make: () => numberQuestion() }));
}

/* ---------- Zeiten ---------- */
function viewTimes() {
  const main = $("main"), now = new Date();
  $("#stats").textContent = "Tage, Monate, Uhrzeit";
  main.innerHTML = "";
  if (lookup(main, "zeiten")) return;
  const today = `Hoy es ${DAYS[(now.getDay() + 6) % 7][0]}, ${dateText(now.getDate(), now.getMonth() + 1).replace(/^el /, "")} de ${now.getFullYear()}.`;
  const clock = clockText(now.getHours(), now.getMinutes() - now.getMinutes() % 5);
  const examples = [[1, 0], [2, 0], [3, 5], [4, 15], [5, 30], [6, 40], [7, 45], [12, 0], [13, 30], [20, 55]];
  const block = (id, title, rows, hints) => `<section class="card" id="${id}"><h3>${title}</h3><table class="conj"><tbody>${rows}</tbody></table>${hintList(hints)}</section>`;
  main.insertAdjacentHTML("beforeend", `<section class="card"><h2>Zeiten</h2>
      <p class="sub">Wochentage, Monate, Jahreszeiten, Tageszeiten, Uhrzeit und Datum. Antippen liest vor.</p>
      <p class="today"><button type="button" class="say" data-say="${esc(today)}" lang="es">${esc(today)}</button></p>
      <button type="button" class="primary wide" id="qstart">Zeitentest starten · ${QUIZ_SIZE} Fragen</button></section>
    ${block("tage", "Wochentage", DAYS.map(([es, de]) => sayRow(es, de)).join(""), TIME_HINTS.days)}
    ${block("monate", "Monate", MONTHS.map(([es, de]) => sayRow(es, de)).join(""), TIME_HINTS.months)}
    ${block("jahreszeiten", "Jahreszeiten", SEASONS.map(([es, de, when]) => sayRow(es, de, when)).join(""), TIME_HINTS.seasons)}
    ${block("tageszeiten", "Tageszeiten", DAYTIMES.map(([es, de, when]) => sayRow(es, de, when)).join("") + RELATIVE.map(([es, de]) => sayRow(es, de)).join(""), TIME_HINTS.daytimes)}
    <section class="card" id="uhrzeit"><h3>Uhrzeit</h3><p>Jetzt: <button type="button" class="say" data-say="${esc(clock)}" lang="es">${esc(clock[0].toUpperCase() + clock.slice(1))}.</button></p>
      <table class="conj"><tbody>${examples.map(([h, m]) => sayRow(clockText(h, m), `${h}:${String(m).padStart(2, "0")}`)).join("")}</tbody></table>${hintList(TIME_HINTS.clock)}</section>
    <section class="card" id="datum"><h3>Datum</h3><table class="conj"><tbody>${[[31, 12, 2026], [1, 1, 2027], [15, 8], [23, 4]].map(([d, m, y]) => sayRow(dateText(d, m, y), `${d}.${m}.${y ? y : ""}`)).join("")}</tbody></table>${hintList(TIME_HINTS.date)}</section>`);
  bindSay();
  $("#qstart").addEventListener("click", () => startQuiz({ view: "zeiten", name: "Zeitentest", title: "Zeitentest", label: "Auf Spanisch", back: "Zurück zu den Zeiten", make: () => timeQuestion() }));
}

/* ---------- Statistik ---------- */
const dm = d => new Date(d + "T12:00").toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
const wd = d => new Date(d + "T12:00").toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });

// Lernkalender: 18 Wochen, Spalte = Woche (Mo–So), Farbe = bewertete Karten im Verhältnis zum Tagesziel
function heatmap() {
  const cards = new Map(S.activity.map(a => [a.day, a.cards])), tested = new Set(S.tests.map(t => day(0, new Date(t.at))));
  const today = day(), now = new Date(today + "T12:00"), back = (now.getDay() + 6) % 7 + 17 * 7; // bis zum Montag vor 17 Wochen
  const days = Array.from({ length: back + 1 }, (_, i) => day(i - back));
  const lvl = c => !c ? 0 : Math.min(4, Math.ceil(c / SET.goal * 4));
  const mon = days.filter((_, i) => i % 7 === 0).map(d => new Date(d + "T12:00").toLocaleDateString("de-DE", { month: "short" }));
  // Monatsname über der ersten Woche des Monats, aber nicht, wenn der nächste Monat schon in den nächsten 2 Wochen beginnt
  const months = mon.map((m, i) => `<span>${m !== mon[i - 1] && mon[i + 1] === m && mon[i + 2] === m ? m : ""}</span>`).join("");
  const cells = days.map(d => { const c = cards.get(d) || 0, t = tested.has(d);
    return `<i class="l${lvl(c)}${d === today ? " today" : ""}" data-tip="${wd(d)}: ${c} ${c === 1 ? "Karte" : "Karten"}${t ? " · Test" : ""}"></i>`; }).join("");
  return `<section class="card"><h3>Lernkalender</h3><p class="sub">Bewertete Karten pro Tag, letzte 18 Wochen. Antippen zeigt den Tag.</p>
    <div class="cal"><div class="cal-m" aria-hidden="true">${months}</div><div class="cal-d" aria-hidden="true"><span>Mo</span><span></span><span>Mi</span><span></span><span>Fr</span><span></span><span></span></div>
      <div class="cal-g" id="cal" role="img" aria-label="Lernkalender: an ${days.filter(d => cards.get(d)).length} von ${days.length} Tagen gelernt">${cells}</div></div>
    <div class="cal-foot"><span class="sub readout" id="cal-read" aria-live="polite">&nbsp;</span><span class="legend sub" aria-hidden="true">weniger <i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i> mehr</span></div></section>`;
}

// Gelernte Wörter (erstmals bewertet) über die Zeit, kumuliert; Linie mit Fadenkreuz beim Berühren
function growth(width) {
  const firsts = S.words.map(w => w.learned_on).filter(Boolean).sort();
  if (!firsts.length) return `<section class="card"><h3>Gelernte Wörter</h3><p class="sub">Noch nichts gelernt. Sobald du Karten bewertest, wächst hier die Kurve.</p></section>`;
  const start = firsts[0], n = Math.round((new Date(day() + "T12:00") - new Date(start + "T12:00")) / 864e5);
  const days = Array.from({ length: n + 1 }, (_, i) => day(i - n));
  let k = 0; const vals = days.map(d => { while (k < firsts.length && firsts[k] <= d) k++; return k; });
  const W = Math.round(Math.max(260, width)), H = 190, L = 36, R = 12, T = 12, B = 24, max = Math.max(5, Math.ceil(vals.at(-1) / 5) * 5);
  const x = i => L + (days.length === 1 ? (W - L - R) : i / (days.length - 1) * (W - L - R)), y = v => T + (1 - v / max) * (H - T - B);
  const pts = vals.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const ticks = [0, max / 2, max].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("");
  const weekly = days.map((d, i) => [d, vals[i]]).filter((_, i, a) => (a.length - 1 - i) % 7 === 0).slice(-12);
  return `<section class="card"><h3>Gelernte Wörter</h3><p class="sub">${vals.at(-1)} von ${S.words.length} Wörtern mindestens einmal gelernt (seit ${dm(start)})</p>
    <svg class="chart" id="growth" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gelernte Wörter, von ${vals[0]} am ${dm(start)} auf ${vals.at(-1)} heute">
      <g class="grid">${ticks}</g>
      <polygon class="area" points="${x(0)},${y(0)} ${pts} ${x(days.length - 1)},${y(0)}"/><polyline class="line" points="${pts}"/>
      <circle class="end" cx="${x(days.length - 1)}" cy="${y(vals.at(-1))}" r="4.5"/>
      <text class="axis" x="${L}" y="${H - 6}">${dm(start)}</text><text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">heute</text>
      <line class="cross" id="cross" y1="${T}" y2="${H - B}" hidden/><circle class="dot" id="dot" r="5" hidden/></svg>
    <p class="sub readout" id="growth-read" aria-live="polite">&nbsp;</p>
    <details class="table"><summary>Als Tabelle</summary><table><thead><tr><th>Tag</th><th>Gelernte Wörter</th></tr></thead><tbody>${weekly.map(([d, v]) => `<tr><td>${dm(d)}</td><td>${v}</td></tr>`).join("")}</tbody></table></details></section>`;
}

function topicProgress() {
  const groups = new Map();
  for (const w of S.words) { const t = w.topic || "Ohne Thema", g = groups.get(t) || { all: 0, learned: 0, sure: 0 }; g.all++; if (w.due) g.learned++; if (w.interval >= 21) g.sure++; groups.set(t, g); }
  const rows = [...groups].sort((a, b) => b[1].learned / b[1].all - a[1].learned / a[1].all || a[0].localeCompare(b[0], "de"));
  return `<section class="card"><h3>Fortschritt je Thema</h3><p class="sub">Anteil der Wörter, die du schon gelernt hast.</p>
    <ul class="bars topicbars">${rows.map(([t, g]) => `<li><span>${t === "Ohne Thema" ? esc(t) : emo(t) + esc(t)}</span>
      <span class="track"><i style="width:${g.learned / g.all * 100}%"></i></span><b>${g.learned}/${g.all}</b></li>`).join("")}</ul></section>`;
}

function viewStats() {
  const main = $("main");
  if (!S.words.length) return emptyWords(main);
  const learned = S.words.filter(w => w.due).length, sure = S.words.filter(w => w.interval >= 21).length, s = streak(activeDays());
  const pct = t => t.answers.filter(a => a.ok).length / t.answers.length * 100;
  const avg = S.tests.length ? Math.round(S.tests.reduce((a, t) => a + pct(t), 0) / S.tests.length) : null;
  $("#stats").textContent = `${learned} von ${S.words.length} gelernt`;
  main.innerHTML = `<div class="tiles">
      <div class="tile"><b>${s}</b> <span>${s === 1 ? "Tag" : "Tage"} in Folge</span></div>
      <div class="tile"><b>${learned}</b> <span>gelernt</span></div>
      <div class="tile"><b>${sure}</b> <span>sicher (≥ 3 Wochen)</span></div>
      <div class="tile"><b>${avg === null ? "–" : avg + " %"}</b> <span>im Test richtig</span></div></div>
    ${heatmap()}${growth(main.clientWidth - 48)}${topicProgress()}`;
  const read = $("#cal-read"), cal = $("#cal");
  const showDay = e => { const c = e.target.closest("[data-tip]"); if (!c) return; cal.querySelector(".sel")?.classList.remove("sel"); c.classList.add("sel"); read.textContent = c.dataset.tip; };
  cal.addEventListener("pointerover", showDay); cal.addEventListener("click", showDay);
  const svg = $("#growth"); if (!svg) return;
  const pts = svg.querySelector(".line").getAttribute("points").split(" ").map(p => p.split(",").map(Number));
  const firsts = S.words.map(w => w.learned_on).filter(Boolean).sort(), n = pts.length - 1;
  const move = e => {
    const r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) / r.width * svg.viewBox.baseVal.width;
    let i = 0; for (let j = 1; j < pts.length; j++) if (Math.abs(pts[j][0] - vx) < Math.abs(pts[i][0] - vx)) i = j;
    const d = day(i - n), v = firsts.filter(f => f <= d).length;
    const cross = $("#cross"), dot = $("#dot");
    cross.setAttribute("x1", pts[i][0]); cross.setAttribute("x2", pts[i][0]); dot.setAttribute("cx", pts[i][0]); dot.setAttribute("cy", pts[i][1]);
    cross.removeAttribute("hidden"); dot.removeAttribute("hidden"); /* SVG kennt .hidden nicht */ $("#growth-read").textContent = `${wd(d)}: ${v} ${v === 1 ? "Wort" : "Wörter"}`;
  };
  svg.addEventListener("pointermove", move); svg.addEventListener("pointerdown", move);
}

/* ---------- Anmeldung und Start ---------- */
function viewLogin() {
  document.body.classList.add("out");
  $("main").innerHTML = `<form class="card" id="login"><h2>Anmelden</h2>
    <label class="f">E-Mail<input id="email" type="email" required autocomplete="username"></label>
    <label class="f">Passwort<input id="pw" type="password" required autocomplete="current-password"></label>
    <p class="err" id="err" hidden></p>
    <button type="submit" class="primary wide">Anmelden</button></form>`;
  $("#login").addEventListener("submit", async e => {
    e.preventDefault();
    const { error } = await sb.auth.signInWithPassword({ email: $("#email").value.trim(), password: $("#pw").value });
    if (!error) return;
    const el = $("#err");
    el.textContent = error.status === 400 ? "E-Mail oder Passwort stimmt nicht."
      : error.status === 429 ? "Zu viele Versuche. Warte ein paar Minuten."
      : "Die Anmeldung ist gerade nicht erreichbar. Prüfe die Verbindung und lade die Seite neu.";
    el.hidden = false;
  });
}

async function start() {
  const { data: { session } } = await sb.auth.getSession();
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" && !session || ev === "SIGNED_OUT") location.reload(); });
  // Offline ohne gültige Anmeldung (abgelaufen) trotzdem mit dem gespeicherten Stand lernen
  const offlineOnly = !session && !navigator.onLine && hasCache();
  if (!session && !offlineOnly) return viewLogin();
  S.email = session?.user.email || "";
  if (session) await sync().catch(console.error); // Offline Gelerntes zuerst senden
  try { [S.words, S.tests, S.activity] = await Promise.all([loadWords(), loadTests(), loadActivity()]); }
  catch (x) { $("main").innerHTML = `<section class="card"><p class="err">Deine Vokabeln sind gerade nicht erreichbar. Lade die Seite in ein paar Minuten neu.</p></section>`; return console.error(x); }
  showNet();
  if (status.offline) toast("Offline: Du lernst mit dem gespeicherten Stand. Änderungen werden später übertragen.");
  addEventListener("online", async () => {
    showNet();
    if (offlineOnly) return location.reload(); // jetzt richtig anmelden
    const n = await sync().catch(x => (console.error(x), 0));
    if (n) toast(`${n} ${n === 1 ? "Änderung" : "Änderungen"} übertragen`);
  });
  addEventListener("offline", showNet);
  // Stand fürs nächste Öffnen ohne Netz merken
  addEventListener("pagehide", () => remember(S.words, S.tests, S.activity));
  document.addEventListener("visibilitychange", () => document.hidden && remember(S.words, S.tests, S.activity));
  render();
}
const showNet = () => { $("#net").hidden = navigator.onLine; };

document.addEventListener("keydown", e => {
  if (view() !== "lernen" || !S.learn?.queue.length || e.target.closest("input, textarea")) return;
  if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) return; // löst den Knopf selbst aus
  if (!S.learn.shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); reveal(); }
  else if (S.learn.shown && ["1", "2", "3", "4"].includes(e.key)) grade(Number(e.key) - 1);
});
speechSynthesis?.getVoices(); // Stimmen vorladen
start();

// Offline: Service Worker hält App und Bibliothek im Gerät. Was diese Seite schon geladen hat, gleich mit
// ablegen, denn der Service Worker sieht erst die nächsten Abrufe.
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(async () => {
  const urls = new Set([location.pathname, ...performance.getEntriesByType("resource").map(e => e.name)
    .filter(u => u.startsWith(location.origin) || u.startsWith("https://cdn.jsdelivr.net/"))]);
  const c = await caches.open("espanol");
  await Promise.all([...urls].map(u => c.add(u).catch(() => {})));
}).catch(() => {});
