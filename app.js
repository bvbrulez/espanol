// Oberfläche: Anmelden, Lernen, Test, Vokabeln
import { addTest, addWords, deleteWord, loadTests, loadWords, sb, updateWord } from "./db.js";
import { checkAnswer, pickHeard, day, next, pickTest, wordStats } from "./srs.js";
import { PERSONS, PERSONS_DE, regular, VERBS } from "./verbs.js";
import { BASIS } from "./words.js";
import { BUILT, VERSION } from "./version.js";

const NEW_PER_DAY = 10;
const $ = sel => document.querySelector(sel);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const S = { words: [], tests: [], learn: null, test: null, edit: null, filter: "", verbQ: "", verbKind: "alle" };

let toastT;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.hidden = false;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3000);
}
const fail = x => { console.error(x); toast("Das hat nicht geklappt. Prüfe die Verbindung und versuche es noch einmal."); };

function speak(text) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "es-ES"; u.rate = 0.9;
    u.voice = speechSynthesis.getVoices().find(v => v.lang.startsWith("es")) || null;
    speechSynthesis.speak(u);
  } catch (x) {}
}

/* ---------- Version im Footer ---------- */
$("#version").textContent = BUILT
  ? `Version ${VERSION} · ${new Date(BUILT).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}`
  : `Version ${VERSION}`;

/* ---------- Hell/Dunkel (isDark, applyTheme: index.html) ---------- */
const syncSwitch = () => $("#theme").setAttribute("aria-checked", isDark());
$("#theme").addEventListener("click", () => { localStorage.setItem("theme", isDark() ? "light" : "dark"); applyTheme(); syncSwitch(); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { applyTheme(); syncSwitch(); });
syncSwitch();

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
const VIEWS = { lernen: viewLearn, test: viewTest, vokabeln: viewWords, verben: viewVerbs };
const view = () => VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : "lernen";
function render() {
  for (const a of document.querySelectorAll("nav a")) a.setAttribute("aria-current", a.hash === "#" + view() ? "page" : "false");
  VIEWS[view()]();
}
addEventListener("hashchange", () => {
  render(); scrollTo(0, 0);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) $("main").animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" });
});

/* ---------- Lernen ---------- */
function buildQueue() {
  const t = day();
  const due = S.words.filter(w => w.due && w.due <= t).sort(() => Math.random() - 0.5);
  const newToday = S.words.filter(w => w.learned_on === t).length;
  const fresh = S.words.filter(w => !w.due).slice(0, Math.max(0, NEW_PER_DAY + (S.learn?.extra || 0) - newToday));
  const queue = [...due];
  fresh.forEach((w, n) => queue.splice(Math.min(queue.length, n * 3 + 2), 0, w)); // neue zwischen die fälligen
  S.learn = { queue, shown: false, extra: S.learn?.extra || 0 };
}

function viewLearn() {
  if (!S.learn) buildQueue();
  const L = S.learn, main = $("main");
  if (!S.words.length) return emptyWords(main);
  const fresh = L.queue.filter(w => !w.due).length;
  $("#stats").textContent = `${L.queue.length - fresh} fällig · ${fresh} neu`;
  if (!L.queue.length) {
    const tomorrow = S.words.filter(w => w.due && w.due <= day(1)).length;
    main.innerHTML = `<section class="card center"><p class="word">¡Hecho!</p><p class="sub">Für heute bist du fertig. Morgen sind ${tomorrow} Wörter fällig.</p>
      ${S.words.some(w => !w.due) ? `<button type="button" id="more">10 weitere neue Wörter</button>` : ""}</section>`;
    $("#more")?.addEventListener("click", () => { S.learn.extra += 10; buildQueue(); render(); });
    return;
  }
  const w = L.queue[0];
  main.innerHTML = `<section class="card">
    <p class="word" lang="es">${esc(w.es)}</p>${w.ex ? `<p class="ex" lang="es">${esc(w.ex)}</p>` : ""}
    <button type="button" class="quiet" id="speak">Anhören</button>
    ${L.shown ? `<hr><p class="de">${esc(w.de)}</p>${w.exde ? `<p class="sub">${esc(w.exde)}</p>` : ""}
      <div class="grades">${["Nochmal", "Schwer", "Gut", "Leicht"].map((l, g) => `<button type="button" data-g="${g}">${l}<small>${label(next(w, g))}</small></button>`).join("")}</div>`
    : `<button type="button" class="primary wide" id="show">Antwort zeigen</button>`}
  </section>`;
  $("#speak").addEventListener("click", () => speak(w.ex ? `${w.es}. ${w.ex}` : w.es));
  $("#show")?.addEventListener("click", reveal);
  for (const b of document.querySelectorAll("[data-g]")) b.addEventListener("click", () => grade(Number(b.dataset.g)));
  ($("#show") || $("[data-g='2']")).focus();
}
const label = n => n.interval === 0 ? "gleich" : n.interval === 1 ? "1 Tag" : n.interval < 30 ? `${n.interval} Tage` : `${Math.round(n.interval / 30)} Mon.`;
function reveal() { S.learn.shown = true; render(); speak(S.learn.queue[0].es); }

async function grade(g) {
  const L = S.learn, w = L.queue[0];
  for (const b of document.querySelectorAll("[data-g]")) b.disabled = true;
  const n = next(w, g);
  try {
    const saved = await updateWord(w.id, { ...n, due: day(n.interval), learned_on: w.learned_on || day() });
    Object.assign(w, saved);
  } catch (x) { fail(x); render(); return; }
  L.queue.shift();
  if (n.interval === 0) L.queue.splice(Math.min(L.queue.length, 3), 0, w); // „Nochmal“: ein paar Karten später wieder
  L.shown = false; render();
}

/* ---------- Test ---------- */
const TEST_SIZE = 15;
function viewTest() {
  const main = $("main"), T = S.test;
  $("#stats").textContent = `${S.tests.length} ${S.tests.length === 1 ? "Test" : "Tests"}`;
  if (!S.words.length) return emptyWords(main);
  if (!T) {
    main.innerHTML = `<section class="card"><h2>Vokabeltest</h2>
      <p class="sub">${Math.min(TEST_SIZE, S.words.length)} Wörter, Deutsch → Spanisch. Du tippst das spanische Wort; Artikel, Groß- und Kleinschreibung zählen nicht. Zuerst kommen die Wörter, die dir schwerfallen.</p>
      <button type="button" class="primary wide" id="start">Test starten</button></section>${stats()}`;
    $("#start").addEventListener("click", () => { S.test = { list: pickTest(S.words, S.tests, TEST_SIZE), i: 0, answers: [], checked: null }; render(); });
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
      ${c ? `<p class="verdict ${c.ok ? "ok" : "no"}">${c.ok ? (c.accent ? "Richtig, achte auf die Akzente: " : "Richtig: ") : "Leider falsch. Richtig: "}<b lang="es">${esc(w.es)}</b></p>` : ""}
      <button type="submit" class="primary wide">${c ? (T.i + 1 < T.list.length ? "Weiter" : "Ergebnis ansehen") : "Prüfen"}</button>
    </form>
    <button type="button" class="quiet" id="quit">Test abbrechen</button></section>`;
  const inp = $("#given");
  $("#answer").addEventListener("submit", async e => {
    e.preventDefault();
    if (!T.checked) {
      const r = checkAnswer(inp.value, w.es);
      T.checked = { given: inp.value.trim(), ...r };
      T.answers.push({ word_id: w.id, es: w.es, de: w.de, given: T.checked.given, ok: r.ok, accent: r.accent });
      if (r.ok) speak(w.es);
      return render();
    }
    T.checked = null;
    if (++T.i < T.list.length) return render();
    try { S.tests.push(await addTest(T.answers)); T.done = true; render(); }
    catch (x) { T.i--; fail(x); } // Antworten bleiben; „Ergebnis ansehen“ versucht es erneut
  });
  $("#mic")?.addEventListener("click", e => listen(e.currentTarget, alts => { inp.value = pickHeard(alts, w.es); $("#answer").requestSubmit(); }));
  $("#quit").addEventListener("click", () => { rec?.abort(); S.test = null; render(); });
  (c ? $("#answer button") : inp).focus();
}

// Spracherkennung (Chrome, Edge, Safari); fehlt sie, gibt es nur das Eintippen.
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function listen(btn, done) {
  if (rec) return rec.stop(); // zweites Tippen beendet das Zuhören
  rec = new SR();
  rec.lang = "es-ES"; rec.maxAlternatives = 5; rec.interimResults = false;
  btn.setAttribute("aria-pressed", "true");
  rec.onresult = e => done([...e.results[0]].map(a => a.transcript));
  rec.onerror = e => e.error !== "aborted" && toast(e.error === "not-allowed" || e.error === "service-not-allowed" ? "Bitte erlaube der Seite den Zugriff aufs Mikrofon."
    : e.error === "no-speech" ? "Nichts gehört. Tippe aufs Mikrofon und sprich das Wort."
    : "Die Spracherkennung klappt gerade nicht. Tipp die Antwort ein.");
  rec.onend = () => { rec = null; btn.setAttribute("aria-pressed", "false"); };
  try { rec.start(); } catch (x) { rec = null; btn.setAttribute("aria-pressed", "false"); fail(x); }
}

function result(main, T) {
  const right = T.answers.filter(a => a.ok).length, wrong = T.answers.filter(a => !a.ok);
  main.innerHTML = `<section class="card center"><p class="sub">Ergebnis</p>
      <p class="word">${right} von ${T.answers.length}</p><p class="sub">${Math.round(right / T.answers.length * 100)} % richtig</p>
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
function emptyWords(main) {
  $("#stats").textContent = "";
  main.innerHTML = `<section class="card center"><h2>Noch keine Vokabeln</h2>
    <p class="sub">Übernimm das Startpaket mit ${BASIS.length} Wörtern oder trag unter „Vokabeln“ deine eigenen ein.</p>
    <button type="button" class="primary wide" id="basis">Startpaket übernehmen</button></section>`;
  $("#basis").addEventListener("click", async e => {
    e.target.disabled = true;
    try {
      S.words.push(...await addWords(BASIS.map(([es, de, ex, exde]) => ({ es, de, ex, exde, source: "basis" }))));
      S.learn = null; toast(`${BASIS.length} Wörter übernommen`); render();
    } catch (x) { e.target.disabled = false; fail(x); }
  });
}

function viewWords() {
  const main = $("main"), w = S.edit;
  $("#stats").textContent = `${S.words.length} Wörter`;
  const q = S.filter.toLowerCase();
  const list = S.words.filter(x => !q || x.es.toLowerCase().includes(q) || x.de.toLowerCase().includes(q)).slice().reverse();
  main.innerHTML = `<form class="card" id="wform" autocomplete="off">
      <h2>${w ? "Vokabel ändern" : "Neue Vokabel"}</h2>
      <div class="grid">
        <label class="f">Spanisch<input id="es" lang="es" required maxlength="120" autocapitalize="off" spellcheck="false" placeholder="z. B. la manzana" value="${esc(w?.es)}"></label>
        <label class="f">Deutsch<input id="de" required maxlength="200" placeholder="z. B. der Apfel" value="${esc(w?.de)}"></label>
        <label class="f">Beispielsatz (optional)<input id="ex" lang="es" maxlength="300" placeholder="z. B. Como una manzana." value="${esc(w?.ex)}"></label>
        <label class="f">Übersetzung (optional)<input id="exde" maxlength="300" placeholder="z. B. Ich esse einen Apfel." value="${esc(w?.exde)}"></label>
      </div>
      <p class="sub">Mehrere richtige Antworten trennst du mit Komma, z. B. „el niño, la niña“.</p>
      <p class="err" id="err" hidden></p>
      <div class="actions">
        ${w ? `<button type="button" class="danger" id="del">Löschen</button><button type="button" id="cancel">Abbrechen</button>` : ""}
        <button type="submit" class="primary">${w ? "Ändern" : "Speichern"}</button>
      </div>
    </form>
    <section class="card"><input id="filter" type="search" placeholder="In ${S.words.length} Wörtern suchen" value="${esc(S.filter)}" aria-label="Vokabeln durchsuchen">
      ${S.words.length ? "" : `<p class="sub">Noch keine Vokabeln. <button type="button" class="link" id="basis">Startpaket mit ${BASIS.length} Wörtern übernehmen</button></p>`}
      <ul class="rows" id="list">${list.map(x => `<li><button type="button" class="row" data-id="${x.id}"><span><b lang="es">${esc(x.es)}</b> · ${esc(x.de)}</span><span class="sub">${x.source === "basis" ? "Startpaket" : "eigene"}</span></button></li>`).join("")}</ul></section>`;

  const form = $("#wform"), err = $("#err"), val = id => $("#" + id).value.trim().replace(/\s+/g, " ");
  form.addEventListener("submit", async e => {
    e.preventDefault(); err.hidden = true;
    const row = { es: val("es"), de: val("de"), ex: val("ex") || null, exde: val("exde") || null };
    if (S.words.some(x => x !== w && x.es === row.es && x.de === row.de)) { err.textContent = `„${row.es}“ mit dieser Bedeutung steht schon in deiner Liste.`; err.hidden = false; return; }
    const btn = form.querySelector("[type=submit]"); btn.disabled = true;
    try {
      if (w) { Object.assign(w, await updateWord(w.id, row)); S.edit = null; toast("Geändert"); }
      else { S.words.push(...await addWords([row])); toast(`Gespeichert: ${row.es}`); }
      S.learn = null; render(); $("#es").focus(); // gleich das nächste Wort eintippen
    } catch (x) { btn.disabled = false; fail(x); }
  });
  $("#cancel")?.addEventListener("click", () => { S.edit = null; render(); });
  $("#del")?.addEventListener("click", async () => {
    if (!confirm(`„${w.es}“ löschen? Der Lernstand dieses Worts geht verloren.`)) return;
    try { await deleteWord(w.id); S.words = S.words.filter(x => x !== w); S.edit = null; S.learn = null; toast("Gelöscht"); render(); }
    catch (x) { fail(x); }
  });
  $("#filter").addEventListener("input", e => {
    S.filter = e.target.value; const pos = e.target.selectionStart;
    render(); const f = $("#filter"); f.focus(); f.setSelectionRange(pos, pos);
  });
  $("#list").addEventListener("click", e => {
    const b = e.target.closest("[data-id]"); if (!b) return;
    S.edit = S.words.find(x => x.id === Number(b.dataset.id)); render(); scrollTo({ top: 0 }); $("#es").focus();
  });
  $("#basis")?.addEventListener("click", () => emptyWords(main));
  if (!w && !q) $("#es").focus();
}

/* ---------- Verben ---------- */
function viewVerbs() {
  const main = $("main"), q = S.verbQ.toLowerCase();
  $("#stats").textContent = `${VERBS.length} Verben`;
  const list = VERBS.filter(v => (S.verbKind === "alle" || (S.verbKind === "unregelmäßig") === v.irregular) && (!q || v.inf.includes(q) || v.de.toLowerCase().includes(q)));
  const model = ["hablar", "comer", "vivir"].map(inf => regular(inf).map(f => [inf.slice(0, -2), f.slice(inf.length - 2)]));
  const chip = k => `<button type="button" class="chip" data-kind="${k}" aria-pressed="${S.verbKind === k}">${k[0].toUpperCase() + k.slice(1)}</button>`;
  main.innerHTML = `<section class="card"><h2>Verben im Präsens</h2>
      <p class="sub">Regelmäßige Verben: Endung -ar, -er oder -ir abschneiden und die Endung der Person anhängen.</p>
      <table class="conj"><thead><tr><th></th><th>-ar · hablar</th><th>-er · comer</th><th>-ir · vivir</th></tr></thead>
      <tbody>${PERSONS.map((p, i) => `<tr><th>${p.split(" / ")[0]}</th>${model.map(m => `<td lang="es">${m[i][0]}<b>${m[i][1]}</b></td>`).join("")}</tr>`).join("")}</tbody></table>
    </section>
    <div class="filters"><input id="vq" type="search" placeholder="Verb suchen" value="${esc(S.verbQ)}" aria-label="Verben durchsuchen">${["alle", "unregelmäßig", "regelmäßig"].map(chip).join("")}</div>
    ${list.map(v => {
      const reg = regular(v.inf), ex = v.ex;
      return `<details class="card verb"><summary><span><b lang="es">${esc(v.inf)}</b> · ${esc(v.de)}</span>${v.irregular ? `<span class="tag">unregelmäßig</span>` : ""}</summary>
        <table class="conj"><tbody>${v.forms.map((f, i) => `<tr><th lang="es">${PERSONS[i]}<small>${PERSONS_DE[i]}</small></th><td lang="es">${f !== reg[i] ? `<mark>${esc(f)}</mark>` : esc(f)}</td></tr>`).join("")}</tbody></table>
        ${v.note ? `<p class="sub">${esc(v.note)}</p>` : ""}
        ${ex ? `<p lang="es"><b>${esc(ex[0])}</b></p><p class="sub">${esc(ex[1])}</p>` : ""}
        <button type="button" class="quiet" data-say="${esc(v.forms.join(", "))}">Anhören</button></details>`;
    }).join("") || `<section class="card"><p class="sub">Kein Verb gefunden.</p></section>`}
    <p class="sub">Markiert: weicht von der Regel ab.</p>`;
  $("#vq").addEventListener("input", e => {
    S.verbQ = e.target.value; const pos = e.target.selectionStart;
    render(); const f = $("#vq"); f.focus(); f.setSelectionRange(pos, pos);
  });
  for (const b of document.querySelectorAll("[data-kind]")) b.addEventListener("click", () => { S.verbKind = b.dataset.kind; render(); });
  for (const b of document.querySelectorAll("[data-say]")) b.addEventListener("click", () => speak(b.dataset.say));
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
  if (!session) return viewLogin();
  $("#user").textContent = session.user.email || "";
  $("#logout").hidden = false;
  $("#logout").addEventListener("click", () => sb.auth.signOut());
  try { [S.words, S.tests] = await Promise.all([loadWords(), loadTests()]); }
  catch (x) { $("main").innerHTML = `<section class="card"><p class="err">Deine Vokabeln sind gerade nicht erreichbar. Lade die Seite in ein paar Minuten neu.</p></section>`; return console.error(x); }
  render();
}

document.addEventListener("keydown", e => {
  if (view() !== "lernen" || !S.learn?.queue.length || e.target.closest("input, textarea")) return;
  if (e.target.closest("button") && (e.key === " " || e.key === "Enter")) return; // löst den Knopf selbst aus
  if (!S.learn.shown && (e.key === " " || e.key === "Enter")) { e.preventDefault(); reveal(); }
  else if (S.learn.shown && ["1", "2", "3", "4"].includes(e.key)) grade(Number(e.key) - 1);
});
speechSynthesis?.getVoices(); // Stimmen vorladen
start();
