// Verben im Präsens. Regelmäßige werden nach ihrer Endung gebildet; unregelmäßige stehen mit allen Formen da.
export const PERSONS = ["yo", "tú", "él / ella / usted", "nosotros", "vosotros", "ellos / ellas / ustedes"];
export const PERSONS_DE = ["ich", "du", "er, sie, es; Sie", "wir", "ihr", "sie; Sie (mehrere)"];

const ENDINGS = { ar: ["o", "as", "a", "amos", "áis", "an"], er: ["o", "es", "e", "emos", "éis", "en"], ir: ["o", "es", "e", "imos", "ís", "en"] };

/** Präsens nach der Regel: Stamm + Endung. */
export const regular = inf => ENDINGS[inf.slice(-2)].map(e => inf.slice(0, -2) + e);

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
].map(([inf, de, forms, note]) => ({ inf, de, irregular: !!forms, forms: forms || regular(inf), note: note || null }));
