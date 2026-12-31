// Wochentage, Monate, Jahreszeiten, Tageszeiten, Uhrzeit und Datum
import { numberWord } from "./numbers.js";

export const DAYS = [["lunes", "Montag"], ["martes", "Dienstag"], ["miércoles", "Mittwoch"], ["jueves", "Donnerstag"], ["viernes", "Freitag"], ["sábado", "Samstag"], ["domingo", "Sonntag"]];
export const MONTHS = [["enero", "Januar"], ["febrero", "Februar"], ["marzo", "März"], ["abril", "April"], ["mayo", "Mai"], ["junio", "Juni"],
  ["julio", "Juli"], ["agosto", "August"], ["septiembre", "September"], ["octubre", "Oktober"], ["noviembre", "November"], ["diciembre", "Dezember"]];
export const SEASONS = [["la primavera", "der Frühling", "März – Juni"], ["el verano", "der Sommer", "Juni – September"], ["el otoño", "der Herbst", "September – Dezember"], ["el invierno", "der Winter", "Dezember – März"]];
export const DAYTIMES = [
  ["la mañana", "der Morgen, Vormittag", "bis etwa 12 Uhr"], ["el mediodía", "der Mittag", "um 12–14 Uhr"], ["la tarde", "der Nachmittag, frühe Abend", "bis etwa 20 Uhr"],
  ["la noche", "der Abend, die Nacht", "ab etwa 20 Uhr"], ["la medianoche", "die Mitternacht", "24 Uhr"], ["la madrugada", "der frühe Morgen", "etwa 1–6 Uhr"],
];
export const RELATIVE = [["hoy", "heute"], ["mañana", "morgen"], ["pasado mañana", "übermorgen"], ["ayer", "gestern"], ["anteayer", "vorgestern"],
  ["esta mañana", "heute Morgen"], ["esta noche", "heute Abend / heute Nacht"], ["mañana por la mañana", "morgen früh"], ["la semana que viene", "nächste Woche"], ["el fin de semana", "das Wochenende"]];

const hourWord = h => (h === 1 ? "una" : numberWord(h)); // la una (weiblich: la hora)

/** Uhrzeit im Alltag (12-Stunden), z. B. 14:30 → "son las dos y media", 12:45 → "es la una menos cuarto". */
export function clockText(h, m) {
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) throw new RangeError(`Uhrzeit erwartet: ${h}:${m}`);
  let hh = h % 12 || 12, rest = "";
  if (m > 30) { hh = hh % 12 + 1; rest = m === 45 ? " menos cuarto" : ` menos ${numberWord(60 - m)}`; }
  else if (m === 15) rest = " y cuarto";
  else if (m === 30) rest = " y media";
  else if (m) rest = ` y ${numberWord(m)}`;
  return `${hh === 1 ? "es la" : "son las"} ${hourWord(hh)}${rest}`;
}

/** Datum: 31.12.2026 → "el treinta y uno de diciembre de 2026"; der 1. auch "el primero" (Lateinamerika). */
export function dateText(d, m, y) {
  const day = d === 1 ? "uno" : numberWord(d);
  return `el ${day} de ${MONTHS[m - 1][0]}${y ? ` de ${y}` : ""}`;
}

// Hinweise mit Ausnahmen
export const TIME_HINTS = {
  days: ["Klein geschrieben, wie alle Wochentage und Monate: <b lang=\"es\">lunes</b>, nicht <i>Lunes</i>.",
    "Mit Artikel statt „am“: <b lang=\"es\">el lunes</b> = am Montag, <b lang=\"es\">los lunes</b> = montags.",
    "<b>Ausnahme:</b> Nur <b lang=\"es\">sábado</b> und <b lang=\"es\">domingo</b> bekommen im Plural ein -s (<b lang=\"es\">los sábados</b>); lunes bis viernes bleiben gleich.",
    "Die Woche beginnt am Montag. <b lang=\"es\">¿Qué día es hoy? – Hoy es jueves.</b>"],
  months: ["Klein geschrieben: <b lang=\"es\">enero</b>. „Im Januar“ = <b lang=\"es\">en enero</b>, ohne Artikel.",
    "<b>Ausnahme:</b> <b lang=\"es\">septiembre</b> darf man auch <b lang=\"es\">setiembre</b> schreiben."],
  seasons: ["„Im Sommer“ = <b lang=\"es\">en verano</b> oder <b lang=\"es\">en el verano</b>.",
    "Auf der Südhalbkugel (Argentinien, Chile …) ist es umgekehrt: Weihnachten ist im Sommer."],
  daytimes: ["„Am Morgen / nachmittags / abends“ ohne Uhrzeit: <b lang=\"es\">por la mañana, por la tarde, por la noche</b>.",
    "Mit Uhrzeit <b lang=\"es\">de</b>: <b lang=\"es\">a las ocho de la mañana</b>, <b lang=\"es\">a las diez de la noche</b>.",
    "<b>Achtung:</b> <b lang=\"es\">mañana</b> heißt „morgen“, <b lang=\"es\">la mañana</b> „der Morgen“. Morgen früh = <b lang=\"es\">mañana por la mañana</b>.",
    "<b lang=\"es\">La tarde</b> reicht in Spanien bis etwa 20 Uhr: <b lang=\"es\">Buenas tardes</b> sagt man auch noch um 19 Uhr."],
  clock: ["Frage: <b lang=\"es\">¿Qué hora es?</b> Antwort mit <b lang=\"es\">son las</b> + Stunde: <b lang=\"es\">Son las tres.</b>",
    "<b>Ausnahme:</b> 1 Uhr ist Einzahl: <b lang=\"es\">Es la una.</b> (auch <b lang=\"es\">es la una y media</b>).",
    "Bis halb mit <b lang=\"es\">y</b>, danach <b lang=\"es\">menos</b> zur nächsten Stunde: 3:20 = <b lang=\"es\">las tres y veinte</b>, 3:40 = <b lang=\"es\">las cuatro menos veinte</b>.",
    "<b lang=\"es\">y cuarto</b> = Viertel nach, <b lang=\"es\">y media</b> = halb (nach!), <b lang=\"es\">menos cuarto</b> = Viertel vor. <b>Achtung:</b> „halb drei“ ist <b lang=\"es\">las dos y media</b>.",
    "„Um“ = <b lang=\"es\">a las</b>: <b lang=\"es\">a las ocho</b>, <b lang=\"es\">a la una</b>. Genau: <b lang=\"es\">en punto</b>. Im Alltag 12 Stunden, in Fahrplänen 24: <b lang=\"es\">a las catorce treinta</b>."],
  date: ["Reihenfolge: <b lang=\"es\">el</b> + Tag + <b lang=\"es\">de</b> + Monat + <b lang=\"es\">de</b> + Jahr: <b lang=\"es\">el treinta y uno de diciembre de 2026</b>.",
    "Normale Zahlen, keine Ordnungszahlen. <b>Ausnahme:</b> der 1. heißt <b lang=\"es\">el uno</b>, in Lateinamerika meist <b lang=\"es\">el primero</b>.",
    "Mit Wochentag: <b lang=\"es\">Hoy es jueves, treinta y uno de diciembre.</b> Frage: <b lang=\"es\">¿Qué fecha es hoy?</b> oder <b lang=\"es\">¿A qué estamos?</b>",
    "Geschrieben wie im Deutschen: 31/12/2026 oder 31-12-2026, Tag vor Monat."],
};

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const pad = n => String(n).padStart(2, "0");

/** Frage für den Zeitentest: Wochentag, Monat, Jahreszeit, Tageszeit, Uhrzeit oder Datum (Deutsch → Spanisch). */
export function timeQuestion(rnd = Math.random) {
  const kind = pick(["day", "month", "season", "daytime", "clock", "clock", "date"], rnd);
  if (kind === "day") { const [es, de] = pick(DAYS, rnd); return { kind, prompt: de, sub: "Wochentag", answer: es, say: es }; }
  if (kind === "month") { const [es, de] = pick(MONTHS, rnd); return { kind, prompt: de, sub: "Monat", answer: es, say: es }; }
  if (kind === "season") { const [es, de] = pick(SEASONS, rnd); return { kind, prompt: de, sub: "Jahreszeit", answer: es, say: es }; }
  if (kind === "daytime") { const [es, de] = pick(DAYTIMES.slice(0, 4), rnd); return { kind, prompt: de, sub: "Tageszeit", answer: es, say: es }; }
  if (kind === "clock") {
    const h = 1 + Math.floor(rnd() * 23), m = pick([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55], rnd), t = clockText(h, m);
    return { kind, prompt: `${h}:${pad(m)} Uhr`, sub: "Wie spät ist es? (ganzer Satz oder nur die Uhrzeit)", answer: `${t}, ${t.replace(/^(es|son) /, "")}`, show: t, say: t };
  }
  const m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 28), t = dateText(d, m);
  return { kind, prompt: `${d}. ${MONTHS[m - 1][1]}`, sub: "Datum mit el … de …", answer: d === 1 ? `${t}, ${t.replace("el uno", "el primero")}` : t, show: t, say: t };
}
