// Verben im Präsens. Regelmäßige werden nach ihrer Endung gebildet; unregelmäßige stehen mit allen Formen da.
export const PERSONS = ["yo", "tú", "él / ella / usted", "nosotros", "vosotros", "ellos / ellas / ustedes"];
export const TENSES = { praesens: "Präsens", perfekt: "Perfekt", futur: "Futur (ir a)" };
export const PERSONS_DE = ["ich", "du", "er, sie, es; Sie", "wir", "ihr", "sie; Sie (mehrere)"];

const ENDINGS = { ar: ["o", "as", "a", "amos", "áis", "an"], er: ["o", "es", "e", "emos", "éis", "en"], ir: ["o", "es", "e", "imos", "ís", "en"] };

const HABER = ["he", "has", "ha", "hemos", "habéis", "han"];
const IR_A = ["voy a", "vas a", "va a", "vamos a", "vais a", "van a"];
// Unregelmäßige Partizipien der Verben in VERBS (der Rest: -ar → -ado, -er/-ir → -ido)
const PARTICIPLE = { hacer: "hecho", decir: "dicho", ver: "visto", poner: "puesto", volver: "vuelto", abrir: "abierto", escribir: "escrito", leer: "leído", creer: "creído" };
export const participle = inf => PARTICIPLE[inf] || inf.slice(0, -2) + (inf.endsWith("ar") ? "ado" : "ido");
export const participleIrregular = inf => inf in PARTICIPLE;

/** Alle sechs Formen eines Verbs in einer Zeit. */
export function conjugate(v, tense) {
  if (tense === "perfekt") return HABER.map(h => `${h} ${participle(v.inf)}`);
  if (tense === "futur") return IR_A.map(a => `${a} ${v.inf}`);
  return v.forms;
}

/** Eine Frage für den Verbtest: zufälliges Verb, zufällige Person, Zeit aus tenses. rnd für Tests austauschbar. */
export function verbQuestion(tenses = Object.keys(TENSES), rnd = Math.random) {
  const v = VERBS[Math.floor(rnd() * VERBS.length)], p = Math.floor(rnd() * 6), tense = tenses[Math.floor(rnd() * tenses.length)];
  return { inf: v.inf, de: v.de, p, tense, answer: conjugate(v, tense)[p] };
}

/** Präsens nach der Regel: Stamm + Endung. */
export const regular = inf => ENDINGS[inf.slice(-2)].map(e => inf.slice(0, -2) + e);

// Beispielsatz je Verb: [Spanisch, Deutsch]
const EXAMPLES = {
  "ser": ["Soy de Alemania.","Ich bin aus Deutschland."],
  "estar": ["Estoy cansado.","Ich bin müde."],
  "tener": ["Tengo dos hermanos.","Ich habe zwei Geschwister."],
  "hacer": ["¿Qué haces hoy?","Was machst du heute?"],
  "ir": ["Voy al trabajo en bici.","Ich fahre mit dem Rad zur Arbeit."],
  "poder": ["¿Puedo pagar con tarjeta?","Kann ich mit Karte zahlen?"],
  "decir": ["¿Qué dices?","Was sagst du?"],
  "querer": ["Quiero un café, por favor.","Ich möchte einen Kaffee, bitte."],
  "saber": ["No sé nadar.","Ich kann nicht schwimmen."],
  "ver": ["Te veo mañana.","Wir sehen uns morgen."],
  "dar": ["Dame la mano.","Gib mir die Hand."],
  "venir": ["¿Vienes con nosotros?","Kommst du mit uns?"],
  "hablar": ["Hablo un poco de español.","Ich spreche ein bisschen Spanisch."],
  "llegar": ["El tren llega a las ocho.","Der Zug kommt um acht an."],
  "pasar": ["¿Qué pasa?","Was ist los?"],
  "deber": ["Debes descansar.","Du solltest dich ausruhen."],
  "poner": ["Pon el libro en la mesa.","Leg das Buch auf den Tisch."],
  "parecer": ["Me parece bien.","Das finde ich gut."],
  "quedar": ["¿Quedamos a las seis?","Treffen wir uns um sechs?"],
  "creer": ["Creo que sí.","Ich glaube schon."],
  "llevar": ["Llevo una chaqueta.","Ich trage eine Jacke."],
  "dejar": ["Déjame en paz.","Lass mich in Ruhe."],
  "seguir": ["Sigue recto.","Geh geradeaus weiter."],
  "encontrar": ["No encuentro mis llaves.","Ich finde meine Schlüssel nicht."],
  "llamar": ["Te llamo luego.","Ich rufe dich später an."],
  "pensar": ["Pienso en ti.","Ich denke an dich."],
  "salir": ["Salgo de casa a las siete.","Ich gehe um sieben aus dem Haus."],
  "volver": ["Vuelvo en cinco minutos.","Ich bin in fünf Minuten zurück."],
  "tomar": ["¿Tomamos algo?","Trinken wir etwas?"],
  "conocer": ["¿Conoces Madrid?","Kennst du Madrid?"],
  "vivir": ["Vivo en una ciudad pequeña.","Ich wohne in einer kleinen Stadt."],
  "sentir": ["Lo siento mucho.","Es tut mir sehr leid."],
  "trabajar": ["Trabajo desde casa.","Ich arbeite von zu Hause."],
  "comer": ["¿Dónde comemos hoy?","Wo essen wir heute?"],
  "beber": ["Bebo mucha agua.","Ich trinke viel Wasser."],
  "entender": ["No entiendo la pregunta.","Ich verstehe die Frage nicht."],
  "esperar": ["Te espero aquí.","Ich warte hier auf dich."],
  "buscar": ["Busco la estación.","Ich suche den Bahnhof."],
  "necesitar": ["Necesito ayuda.","Ich brauche Hilfe."],
  "gustar": ["Me gusta el mar.","Ich mag das Meer."],
  "empezar": ["La película empieza ya.","Der Film fängt gleich an."],
  "abrir": ["¿A qué hora abren?","Um wie viel Uhr öffnen sie?"],
  "pagar": ["Pago yo.","Ich zahle."],
  "escribir": ["Escríbeme un mensaje.","Schreib mir eine Nachricht."],
  "leer": ["Leo antes de dormir.","Ich lese vor dem Schlafen."],
  "aprender": ["Aprendo español.","Ich lerne Spanisch."],
  "comprar": ["Compro pan cada mañana.","Ich kaufe jeden Morgen Brot."],
  "dormir": ["Duermo ocho horas.","Ich schlafe acht Stunden."],
  "jugar": ["Los niños juegan en el parque.","Die Kinder spielen im Park."],
  "ayudar": ["¿Me ayudas?","Hilfst du mir?"],
};

// [Infinitiv, Deutsch, Formen (null = regelmäßig), Hinweis]
export const VERBS = [
  ["ser", "sein (dauerhaft)", ["soy", "eres", "es", "somos", "sois", "son"], "ganz unregelmäßig"],
  ["estar", "sein (Zustand, Ort)", ["estoy", "estás", "está", "estamos", "estáis", "están"], "ich-Form auf -oy, Betonung auf der Endung"],
  ["tener", "haben", ["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"], "ich-Form auf -go, sonst e → ie"],
  ["hacer", "machen, tun", ["hago", "haces", "hace", "hacemos", "hacéis", "hacen"], "nur die ich-Form: -go"],
  ["ir", "gehen, fahren", ["voy", "vas", "va", "vamos", "vais", "van"], "ganz unregelmäßig"],
  ["poder", "können", ["puedo", "puedes", "puede", "podemos", "podéis", "pueden"], "o → ue (nicht bei wir und ihr)"],
  ["decir", "sagen", ["digo", "dices", "dice", "decimos", "decís", "dicen"], "ich-Form auf -go, sonst e → i"],
  ["querer", "wollen; lieben", ["quiero", "quieres", "quiere", "queremos", "queréis", "quieren"], "e → ie (nicht bei wir und ihr)"],
  ["saber", "wissen; können (gelernt)", ["sé", "sabes", "sabe", "sabemos", "sabéis", "saben"], "nur die ich-Form: sé"],
  ["ver", "sehen", ["veo", "ves", "ve", "vemos", "veis", "ven"], "ich-Form veo, ihr ohne Akzent"],
  ["dar", "geben", ["doy", "das", "da", "damos", "dais", "dan"], "ich-Form auf -oy, ihr ohne Akzent"],
  ["venir", "kommen", ["vengo", "vienes", "viene", "venimos", "venís", "vienen"], "ich-Form auf -go, sonst e → ie"],
  ["hablar", "sprechen", null, "Musterverb auf -ar"],
  ["llegar", "ankommen", null],
  ["pasar", "passieren; verbringen", null],
  ["deber", "müssen, sollen", null],
  ["poner", "stellen, legen", ["pongo", "pones", "pone", "ponemos", "ponéis", "ponen"], "nur die ich-Form: -go"],
  ["parecer", "scheinen", ["parezco", "pareces", "parece", "parecemos", "parecéis", "parecen"], "ich-Form auf -zco"],
  ["quedar", "bleiben; sich verabreden", null],
  ["creer", "glauben", null],
  ["llevar", "tragen; mitnehmen", null],
  ["dejar", "lassen; verlassen", null],
  ["seguir", "weitermachen, folgen", ["sigo", "sigues", "sigue", "seguimos", "seguís", "siguen"], "e → i (nicht bei wir und ihr), ich-Form sigo ohne u"],
  ["encontrar", "finden", ["encuentro", "encuentras", "encuentra", "encontramos", "encontráis", "encuentran"], "o → ue (nicht bei wir und ihr)"],
  ["llamar", "rufen; anrufen", null],
  ["pensar", "denken", ["pienso", "piensas", "piensa", "pensamos", "pensáis", "piensan"], "e → ie (nicht bei wir und ihr)"],
  ["salir", "hinausgehen; abfahren", ["salgo", "sales", "sale", "salimos", "salís", "salen"], "nur die ich-Form: -go"],
  ["volver", "zurückkommen", ["vuelvo", "vuelves", "vuelve", "volvemos", "volvéis", "vuelven"], "o → ue (nicht bei wir und ihr)"],
  ["tomar", "nehmen; trinken", null],
  ["conocer", "kennen, kennenlernen", ["conozco", "conoces", "conoce", "conocemos", "conocéis", "conocen"], "ich-Form auf -zco"],
  ["vivir", "leben, wohnen", null, "Musterverb auf -ir"],
  ["sentir", "fühlen; bedauern", ["siento", "sientes", "siente", "sentimos", "sentís", "sienten"], "e → ie (nicht bei wir und ihr)"],
  ["trabajar", "arbeiten", null],
  ["comer", "essen", null, "Musterverb auf -er"],
  ["beber", "trinken", null],
  ["entender", "verstehen", ["entiendo", "entiendes", "entiende", "entendemos", "entendéis", "entienden"], "e → ie (nicht bei wir und ihr)"],
  ["esperar", "warten; hoffen", null],
  ["buscar", "suchen", null],
  ["necesitar", "brauchen", null],
  ["gustar", "gefallen", null, "meist rückwärts gebraucht: me gusta el mar (mir gefällt das Meer), me gustan los perros"],
  ["empezar", "anfangen", ["empiezo", "empiezas", "empieza", "empezamos", "empezáis", "empiezan"], "e → ie (nicht bei wir und ihr)"],
  ["abrir", "öffnen", null],
  ["pagar", "bezahlen", null],
  ["escribir", "schreiben", null],
  ["leer", "lesen", null],
  ["aprender", "lernen", null],
  ["comprar", "kaufen", null],
  ["dormir", "schlafen", ["duermo", "duermes", "duerme", "dormimos", "dormís", "duermen"], "o → ue (nicht bei wir und ihr)"],
  ["jugar", "spielen", ["juego", "juegas", "juega", "jugamos", "jugáis", "juegan"], "u → ue (nicht bei wir und ihr)"],
  ["ayudar", "helfen", null],
].map(([inf, de, forms, note]) => ({ inf, de, irregular: !!forms, forms: forms || regular(inf), note: note || null, ex: EXAMPLES[inf] }));
