// Zahlen 0–100 auf Spanisch, dazu Ordinalzahlen und Hinweise
const ONES = ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
  "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve",
  "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const TENS = { 30: "treinta", 40: "cuarenta", 50: "cincuenta", 60: "sesenta", 70: "setenta", 80: "ochenta", 90: "noventa" };

/** 0–100 als Wort: 0–29 eigene Wörter, ab 31 „Zehner y Einer“, 100 = cien. */
export function numberWord(n) {
  if (!Number.isInteger(n) || n < 0 || n > 100) throw new RangeError(`Zahl 0–100 erwartet: ${n}`);
  if (n === 100) return "cien";
  if (n < 30) return ONES[n];
  const t = n - n % 10;
  return n % 10 ? `${TENS[t]} y ${ONES[n % 10]}` : TENS[t];
}

/** Warum eine Zahl besonders ist (für die Markierung in der Tabelle), sonst "". */
export function numberNote(n) {
  if (n <= 15) return "eigenes Wort";
  if (n <= 19) return "dieci- + Einer";
  if (n >= 21 && n <= 29) return [22, 23, 26].includes(n) ? "zusammen, mit Akzent" : "zusammen geschrieben";
  if (n === 100) return "cien";
  return "";
}

export const ORDINALS = [
  ["1.", "primero", "primer vor männlichem Nomen: el primer día"], ["2.", "segundo", ""], ["3.", "tercero", "tercer vor männlichem Nomen: el tercer piso"],
  ["4.", "cuarto", ""], ["5.", "quinto", ""], ["6.", "sexto", ""], ["7.", "séptimo", ""], ["8.", "octavo", ""], ["9.", "noveno", ""], ["10.", "décimo", ""],
];

// Hinweise mit Ausnahmen; [Titel, Text (HTML erlaubt, nur feste Inhalte)]
export const NUMBER_HINTS = [
  ["0–15: eigene Wörter", "Diese Zahlen lernst du einzeln: <b lang=\"es\">cero, uno, dos … once, doce, trece, catorce, quince</b>."],
  ["16–19: dieci- + Einer", "Zusammengeschrieben: <b lang=\"es\">dieciséis, diecisiete, dieciocho, diecinueve</b>. <b>Ausnahme:</b> <b lang=\"es\">dieciséis</b> hat einen Akzent."],
  ["21–29: ein Wort", "<b lang=\"es\">veinte</b> wird zu <b lang=\"es\">veinti-</b>: veintiuno, veinticuatro. <b>Akzent</b> bei <b lang=\"es\">veintidós, veintitrés, veintiséis</b>."],
  ["Ab 31: getrennt mit y", "Zehner <b lang=\"es\">y</b> Einer, drei Wörter: <b lang=\"es\">treinta y uno, cuarenta y cinco, noventa y nueve</b>. Das <i>y</i> steht nur zwischen Zehnern und Einern, nie nach Hundertern: <b lang=\"es\">ciento cinco</b>."],
  ["uno → un / una", "Vor einem Nomen fällt das -o weg: <b lang=\"es\">un libro, veintiún años, treinta y un días</b>. Vor weiblichen Nomen: <b lang=\"es\">una casa, veintiuna personas</b>. Allein beim Zählen: <b lang=\"es\">uno</b>."],
  ["100: cien oder ciento", "Genau 100 heißt <b lang=\"es\">cien</b> (auch vor Nomen: <b lang=\"es\">cien euros</b>). Ab 101 <b lang=\"es\">ciento</b>: <b lang=\"es\">ciento uno, ciento veinte</b>. <b>Ausnahme:</b> 200–900 passen sich dem Nomen an (<b lang=\"es\">doscientas personas</b>) und sind teils unregelmäßig: <b lang=\"es\">quinientos (500), setecientos (700), novecientos (900)</b>."],
  ["Tausend und Jahre", "<b lang=\"es\">mil</b> ohne <i>un</i>: <b lang=\"es\">mil, dos mil</b>. Jahre spricht man als ganze Zahl: 2026 = <b lang=\"es\">dos mil veintiséis</b>, 1999 = <b lang=\"es\">mil novecientos noventa y nueve</b>. Millionen mit <i>de</i>: <b lang=\"es\">un millón de personas</b>."],
  ["Komma und Punkt", "In Spanien wie im Deutschen: 3,5 = <b lang=\"es\">tres coma cinco</b>, 1.000 = tausend. In Mexiko und Teilen Lateinamerikas umgekehrt: 3.5 und 1,000."],
  ["Alter und Uhrzeit", "Alter mit <b lang=\"es\">tener</b>: <b lang=\"es\">Tengo treinta años.</b> Uhrzeit mit Artikel: <b lang=\"es\">Es la una, son las dos.</b> Mehr unter <i>Zeiten</i>."],
  ["Ordnungszahlen", "Meist nur bis 10 gebraucht, danach die normale Zahl: <b lang=\"es\">el siglo veintiuno</b> (das 21. Jahrhundert). <b>Ausnahme:</b> <b lang=\"es\">primero</b> und <b lang=\"es\">tercero</b> verlieren vor männlichen Nomen das -o."],
];

/** Frage für den Zahlentest: zufällige Zahl 0–100. */
export function numberQuestion(rnd = Math.random) {
  const n = Math.floor(rnd() * 101);
  return { prompt: String(n), sub: "als Wort", answer: numberWord(n), say: numberWord(n) };
}
