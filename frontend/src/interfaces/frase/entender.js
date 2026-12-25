// Lee lo que se escribe en «La frase» y dice qué es: un pago, una reserva, una pregunta, un cliente…
// Todo se resuelve aquí mismo, con reglas y con los nombres de tus reservas: sin internet y sin sorpresas
// (la misma frase da siempre lo mismo). Son funciones puras: no leen la hora ni tocan la pantalla.
// Se trabaja sobre el texto «llano» (minúsculas y sin acentos) que mide lo mismo que el original, así
// cada pieza encontrada sabe dónde está en lo que escribiste.

const uno = (c) => { const x = c.normalize("NFD")[0].toLowerCase(); return x.length === 1 ? x : c; };
export const llano = (s) => { let r = ""; for (let i = 0; i < s.length; i++) r += uno(s[i]); return r; };
const cent = (n) => Math.round(n * 100) / 100;
const alt = (l) => [...l].sort((a, b) => b.length - a.length).join("|");

// ── fechas ──
const MES = [["enero", "january", "ene", "jan"], ["febrero", "february", "feb"], ["marzo", "march", "mar"], ["abril", "april", "abr", "apr"], ["mayo", "may"], ["junio", "june", "jun"], ["julio", "july", "jul"], ["agosto", "august", "ago", "aug"], ["septiembre", "september", "setiembre", "sept", "sep", "set"], ["octubre", "october", "oct"], ["noviembre", "november", "nov"], ["diciembre", "december", "dic", "dec"]];
const SEM = [["lunes", "monday"], ["martes", "tuesday"], ["miercoles", "wednesday"], ["jueves", "thursday"], ["viernes", "friday"], ["sabado", "saturday"], ["domingo", "sunday"]];
const lugarDe = (tabla) => Object.fromEntries(tabla.flatMap((v, i) => v.map((x) => [x, i])));
const NMES = lugarDe(MES), NSEM = lugarDe(SEM);
const M = alt(Object.keys(NMES)), MLARGO = alt([...MES.flatMap((v) => v.slice(0, 2)), "setiembre"]), S = alt(Object.keys(NSEM));
const DIA_MS = 86400000;
const aFecha = (y, m, d) => { const t = new Date(Date.UTC(y, m, d)); return t.getUTCMonth() === ((m % 12) + 12) % 12 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : ""; };
export const suma = (f, n) => new Date(Date.parse(f) + n * DIA_MS).toISOString().slice(0, 10);
export const diaSem = (f) => (new Date(f).getUTCDay() + 6) % 7;                     // 0 = lunes
const partes = (f) => [+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)];
/** El 13 de marzo que viene (o el último que pasó). Mira varios años por el 29 de febrero. */
const delAnio = (m, d, hoy, atras) => { const [y] = partes(hoy); for (let i = 0; i < 9; i++) { const f = aFecha(atras ? y - i : y + i, m, d); if (f && (atras ? f <= hoy : f >= hoy)) return f; } return ""; };
/** El próximo día 13 (si es sábado 13, el que caiga en sábado). */
const delMes = (d, hoy, sem = null, atras = false) => {
  const [y, m] = partes(hoy);
  const busca = (vale) => { for (let i = 0; i < 40; i++) { const f = aFecha(y, atras ? m - i : m + i, d); if (f && (atras ? f <= hoy : f >= hoy) && vale(f)) return f; } return ""; };
  return (sem !== null && busca((f) => diaSem(f) === sem)) || busca(() => true);
};
const anio = (a, hoy) => (a.length === 2 ? Math.floor(+hoy.slice(0, 4) / 100) * 100 + +a : +a);
// un número de día no lleva detrás «mil», «pm», «invitados»… ni es parte de otro número
const DIAN = ["primero", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidos", "veintitres", "veinticuatro", "veinticinco", "veintiseis", "veintisiete", "veintiocho", "veintinueve", "treinta", "treinta y uno"];
const NO = "(?!\\s*(?:mil\\b|k\\b|%|:\\d|h\\b|hrs?\\b|horas?\\b|am\\b|pm\\b|a\\.\\s?m|p\\.\\s?m|de la (?:manana|tarde|noche|madrugada)|invitad|persona|pax|guests|people|anos)|[.,]?\\d)";
const ENTRADA = /^(?:(?:para|desde|hasta|a|en|el|este|esta|al|del|de|on|the|this|for|dia)\s+)*/;

/** Fechas, meses y periodos del texto: [{desde, ini, fin, fecha | mes | rango | mala}] */
export function fechasEn(p, hoy, { en = false, atras = false, texto = p, ocupado = () => false } = {}) {
  const out = [];
  const pon = (re, f) => {
    for (const m of p.matchAll(new RegExp(re, "g"))) {
      const fin = m.index + m[0].trimEnd().length;
      if (ocupado(m.index, fin) || out.some((x) => m.index < x.fin && fin > x.desde)) continue;
      const r = f(m); if (!r) continue;
      out.push({ desde: m.index, ini: m.index + m[0].match(ENTRADA)[0].length, fin, ...r });
    }
  };
  const [hy, hm] = partes(hoy), sem = diaSem(hoy);
  const conAnio = (m, d, a) => { const f = a ? aFecha(anio(a, hoy), m, d) : delAnio(m, d, hoy, atras); return f ? { fecha: f, exacta: !!a, md: [m, d] } : { mala: true }; };
  const PRE = "(?:\\b(?:para|desde|hasta|a|en|on|for)\\s+)?(?:\\b(?:el|este|al|del|the|this)\\s+)?";
  pon(`${PRE}\\b(\\d{4})-(\\d{1,2})-(\\d{1,2})\\b`, (m) => conAnio(+m[2] - 1, +m[3], m[1]));
  pon(`${PRE}(?:\\b(?:dia|${S}),?\\s+)?\\b(\\d{1,2})(?:([/-])(\\d{1,2})(?:\\2(\\d{4}|\\d{2}))?|\\.(\\d{1,2})\\.(\\d{4}|\\d{2}))\\b(?![/-]?\\d)`, (m) => {
    let [d, me] = [+m[1], +(m[3] || m[5])]; if (en ? d <= 12 : me > 12 && d <= 12) [d, me] = [me, d];
    return me >= 1 && me <= 12 && d >= 1 && d <= 31 ? conAnio(me - 1, d, m[4] || m[6]) : { mala: true };
  });
  const A4 = "(?:,?\\s*(?:de|del|of)?\\s*(20\\d{2})(?![.,]?\\d)|\\s+(?:de|del)\\s+(\\d{2})(?!\\s*(?:mil|k)\\b|[.,:]?\\d))?";
  pon(`${PRE}(?:\\b(?:${S}),?\\s+)?(?:el\\s+)?(?:dia\\s+)?\\b(\\d{1,2}|${alt(DIAN)}|uno)(?:ro|er|st|nd|rd|th|°|º)?\\s*(?:de\\s+|of\\s+)?\\b(${M})\\b\\.?${A4}`, (m) => conAnio(NMES[m[2]], DIAN.indexOf(m[1]) + 1 || +m[1] || 1, m[3] || m[4]));
  pon(`${PRE}(?:\\b(?:${S}),?\\s+)?\\b(${MLARGO}${en ? `|${M}` : ""})\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b${NO}(?:,?\\s*(20\\d{2})(?![.,]?\\d))?`, (m) => conAnio(NMES[m[1]], +m[2], m[3]));
  pon(`${PRE}\\b(${S}),?\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b${NO}`, (m) => { const f = +m[2] >= 1 && +m[2] <= 31 && delMes(+m[2], hoy, NSEM[m[1]], atras); return f ? { fecha: f } : null; });

  // «el último sábado de marzo», «el segundo domingo de mayo»
  pon(`${PRE}\\b(primer|segundo|tercer|cuarto|ultimo|first|second|third|fourth|last)\\s+(${S})\\s+(?:de|del|of|in)\\s+(${M})\\b${A4}`, (m) => {
    const cual = { primer: 0, first: 0, segundo: 1, second: 1, tercer: 2, third: 2, cuarto: 3, fourth: 3 }[m[1]], k = NMES[m[3]], a = m[4] || m[5];
    for (let y = a ? anio(a, hoy) : hy; ; y++) {
      const l = []; for (let d = 1; d <= 31; d++) { const f = aFecha(y, k, d); if (f && diaSem(f) === NSEM[m[2]]) l.push(f); }
      const f = l[cual ?? l.length - 1]; if (a || f >= hoy) return { fecha: f, exacta: !!a };
    }
  });
  pon("\\b(?:pasado manana|day after tomorrow)\\b", () => ({ fecha: suma(hoy, 2) }));
  pon("\\b(?:anteayer|antier|antes de ayer)\\b", () => ({ fecha: suma(hoy, -2) }));
  pon("(?:\\bpara\\s+)?\\b(?:hoy|esta (?:noche|tarde|manana)|today|tonight)\\b", () => ({ fecha: hoy }));
  pon("\\b(?:ayer|yesterday)\\b", () => ({ fecha: suma(hoy, -1) }));
  // «mañana» es el día siguiente, salvo en «de la mañana» o «en la mañana»
  pon("(?:\\bpara\\s+)?\\b(?:manana|tomorrow)\\b", (m) => (/\b(?:la|cada|una)\s+$/.test(p.slice(0, m.index)) ? null : { fecha: suma(hoy, 1) }));
  pon("\\b(?:en|dentro de|in)\\s+(\\d{1,2}|una?|an?|dos|tres|cuatro|two|three|four)\\s+(dias?|semanas?|mes(?:es)?|days?|weeks?|months?)\\b", (m) => {
    const n = { un: 1, una: 1, a: 1, an: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4 }[m[1]] ?? +m[1];
    if (/^mes|^month/.test(m[2])) { const [y, me, d] = partes(hoy); let f = ""; for (let k = d; !f; k--) f = aFecha(y, me + n, k); return { fecha: f }; }
    return { fecha: suma(hoy, n * (/^sem|^week/.test(m[2]) ? 7 : 1)) };
  });
  pon("(?:\\b(?:para|en|this|the)\\s+)?(?:\\b(?:el|este|al)\\s+)?(?:\\b(proximo|next|siguiente)\\s+)?\\b(?:fin de semana|finde|weekend)\\b(?:\\s+(que viene|proximo|siguiente))?", (m) => {
    const lejos = !!(m[1] || m[2]) && sem >= 5, s = suma(hoy, (sem === 6 ? -1 : 5 - sem) + (lejos ? 7 : 0));
    return { rango: [s < hoy ? hoy : s, suma(s, 1)], nombre: "finde" };
  });
  pon("(?:\\b(?:para|en|de|this|the)\\s+)?(?:\\b(?:la|esta)\\s+)?(?:\\b(proxima|next|siguiente|last|pasada)\\s+)?\\b(?:semana|week)\\b(?:\\s+(que viene|proxima|siguiente|pasada))?", (m) => {
    if (!/esta|this|proxima|next|siguiente|viene|pasada|last|la semana/.test(m[0])) return null;
    const v = `${m[1] || ""}${m[2] || ""}`, k = /pasada|last/.test(v) ? -1 : v ? 1 : 0, l = suma(hoy, -sem + 7 * k);
    return { rango: [l, suma(l, 6)], nombre: k ? (k > 0 ? "semana proxima" : "semana pasada") : "semana" };
  });
  pon(`${PRE}(?:\\b(proximo|pasado|siguiente|next|last)\\s+)?\\b(${S})\\b(?:\\s+(que viene|proximo|siguiente|pasado))?`, (m) => {
    // sin «el» ni «este» puede ser un nombre: Domingo Pérez
    const antes = p.slice(0, m.index).match(/(\S+)\s*$/)?.[1], solo = m[0].trim() === (m[2] + (m[3] ? ` ${m[3]}` : ""));
    if (solo && !m[3] && (/^(?:de|y|e|a|&|con|of|from|and)$/.test(antes || "") || (!antes && /^\s+(?!en\b|a\b|por\b|\d)\S/.test(p.slice(m.index + m[0].length))))) return null;
    // «Hotel Santo Domingo», «Ana Domingo»
    if (solo && NSEM[m[2]] === 6 && (/^(?:san|santo|don)$/.test(antes || "") || (/^[^\sa-z]/.test(texto.slice(m.index)) && /(?:^|\s)[^\sa-z\d][^\s,]*\s+$/.test(texto.slice(0, m.index))))) return null;
    const v = `${m[1] || ""}${m[3] || ""}`, k = NSEM[m[2]];
    if (/pasado|last/.test(v) || (atras && !v)) return { fecha: suma(hoy, -(((sem - k + 6) % 7) + 1)) };
    return { fecha: suma(hoy, ((k - sem + 7) % 7) || (v ? 7 : 0)) };
  });
  pon(`(?:\\b(?:para|desde|on|for)\\s+)?\\b(?:el|al|del|dia)\\s+(?:dia\\s+)?(\\d{1,2})\\b${NO}`, (m) => { const f = +m[1] >= 1 && +m[1] <= 31 && delMes(+m[1], hoy, null, atras); return f ? { fecha: f } : null; });
  pon("(?:\\b(?:on|for)\\s+)?(?:\\bthe\\s+)?\\b(\\d{1,2})(?:st|nd|rd|th)\\b", (m) => { const f = +m[1] <= 31 && delMes(+m[1], hoy, null, atras); return f ? { fecha: f } : null; });
  pon("(?:\\b(?:para|en|de)\\s+)?(?:\\b(?:el|este|del|this)\\s+)?(?:\\b(proximo|next|last|pasado)\\s+)?\\b(?:mes|month)\\b(?:\\s+(que viene|proximo|siguiente|pasado))?", (m) => {
    if (!/este|this|proximo|next|last|pasado|viene|siguiente|el mes/.test(m[0])) return null;
    const v = `${m[1] || ""}${m[2] || ""}`, t = new Date(Date.UTC(hy, hm + (/pasado|last/.test(v) ? -1 : v ? 1 : 0), 1));
    return { mes: { year: t.getUTCFullYear(), month: t.getUTCMonth() } };
  });
  // un mes solo («enero», «en marzo de 2027»). «suelto»: sin «en» delante también puede ser un nombre (Julio, Abril)
  pon(`(?:\\b(en|para|durante|todo|in|for|during|de|del)\\s+)?(?:\\b(?:mes de|proximo|next|last|pasado)\\s+)?\\b(${MLARGO})\\b(?:\\s+(pasado))?(?:\\s+(?:de\\s+|del\\s+)?(20\\d{2})(?![.,]?\\d))?`, (m) => {
    const k = NMES[m[2]], ido = atras || /pasado|last/.test(m[0]);
    const y = m[4] ? +m[4] : ido ? (k > hm || (k === hm && !atras) ? hy - 1 : hy) : k < hm ? hy + 1 : hy;
    return { mes: { year: y, month: k }, exacta: !!m[4], suelto: !/^(?:en|para|durante|todo|in|for|during)$/.test(m[1] || "") };
  });
  return out.sort((a, b) => a.ini - b.ini);
}

// ── horas ──
const NHORA = { una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
const SUF = "a\\.?\\s?m\\b\\.?|p\\.?\\s?m\\b\\.?|(?:de|en|por) la (?:manana|tarde|noche|madrugada)|del mediodia|in the (?:morning|afternoon|evening)|at night|hrs?\\b\\.?|horas?\\b|h\\b";
const hora = (h, mi, suf = "") => {
  if (h > 24 || mi > 59) return "";
  const tarde = /^p|tarde|mediodia|afternoon|evening/.test(suf), noche = /noche|night/.test(suf), temprano = /^a|manana|madrugada|morning/.test(suf);
  let x = h;
  if ((tarde || noche) && h < 12) x += 12; else if ((temprano || noche) && h === 12) x = 0;
  else if (!suf && h >= 1 && h <= 7) x += 12;                                        // «a las 4» de un evento es de la tarde
  return `${String(x % 24).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
};
export function horasEn(p, ocupado = () => false) {
  const out = [];
  const pon = (re, f) => {
    for (const m of p.matchAll(new RegExp(re, "g"))) {
      const fin = m.index + m[0].trimEnd().length; if (ocupado(m.index, fin) || out.some((x) => m.index < x.fin && fin > x.desde)) continue;
      const v = f(m); if (v) out.push({ desde: m.index, ini: m.index + m[0].match(/^(?:(?:a|de|desde|at|from|tipo|por|como)\s+)*(?:las?\s+)?/)[0].length, fin, hora: v });
    }
  };
  pon(`\\b(?:de|from)\\s+(?:las?\\s+)?(\\d{1,2})(?::(\\d{2}))?\\s*(?:a|to|-)\\s*(?:las?\\s+)?\\d{1,2}(?::\\d{2})?\\s*(${SUF})`, (m) => hora(+m[1], +(m[2] || 0), m[3]));
  const N = alt(Object.keys(NHORA));
  pon(`\\b(?:(?:a|de|desde|tipo|por|como a)\\s+)?(?:las?|at)\\s+(?:(\\d{1,2})(?:[:.h](\\d{2}))?\\b(?!\\s*(?:mil|k)\\b|[.,]\\d|/)|(${N})\\b)(?:\\s+(y media|y cuarto|menos cuarto|en punto))?\\s*(${SUF})?`, (m) => {
    if (!m[2] && !m[4] && !m[5] && m[3] && !/^(?:a|at|de|desde)\b/.test(m[0])) return "";  // «las tres» personas no es una hora
    const h = m[3] ? NHORA[m[3]] : +m[1], mi = m[4] === "y media" ? 30 : m[4] === "y cuarto" ? 15 : +(m[2] || 0);
    if (m[4] !== "menos cuarto") return hora(h, mi, m[5]);
    const v = hora(h, 0, m[5]); return v && `${String((+v.slice(0, 2) + 23) % 24).padStart(2, "0")}:45`;
  });
  pon(`\\b(\\d{1,2})(?::(\\d{2}))?\\s*(${SUF})`, (m) => hora(+m[1], +(m[2] || 0), m[3]));
  pon("\\b(\\d{1,2}):(\\d{2})\\b", (m) => hora(+m[1], +m[2]));
  pon("(?:\\b(?:a|al|at)\\s+)?\\b(?:mediodia|noon)\\b", () => "12:00");
  pon("(?:\\b(?:a|at)\\s+)?(?:la\\s+)?\\b(?:medianoche|midnight)\\b", () => "00:00");
  return out.sort((a, b) => a.ini - b.ini);
}

// ── cantidades ──
const NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintiun: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90,
  cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900,
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const MILES = { mil: 1000, miles: 1000, k: 1000, thousand: 1000, grand: 1000, millon: 1e6, millones: 1e6, million: 1e6 };
const PAL = alt([...Object.keys(NUM), "mil", "millon", "millones", "hundred", "thousand", "million"]);
const MONEDA = "(?:quetzal(?:es)?|pesos|dolares|euros|lempiras|dollars|bucks|gtq|usd)";
/** «dos mil quinientos» -> 2500. Devuelve NaN si son solo unidades sueltas («una boda»). */
const palabrasNumero = (s, valeChico = false) => {
  let total = 0, parte = 0, grande = false;
  for (const w of s.split(/\s+/)) {
    if (w === "y" || w === "and") continue;
    if (MILES[w]) { total += (parte || 1) * MILES[w]; parte = 0; grande = true; }
    else if (w === "hundred") { parte = (parte || 1) * 100; grande = true; }
    else { parte += NUM[w]; if (NUM[w] >= 100) grande = true; }
  }
  return grande || valeChico ? total + parte : NaN;
};
// un separador con tres cifras detrás es de miles (igual que leerMonto en useEstudio)
const valor = (x) => { const n = x.replace(/[\s'\u2019]/g, ""), u = Math.max(n.lastIndexOf(","), n.lastIndexOf(".")), cola = u < 0 ? "" : n.slice(u + 1); return Number(cola && cola.length !== 3 ? `${n.slice(0, u).replace(/[.,]/g, "")}.${cola}` : n.replace(/[.,]/g, "")); };
const SIGNO = "(?:(?:\\b(?:q|rd|us))?\\$|\\b(?:q|l|gtq|usd)\\b\\.?|\\bq(?=\\d)|€)";
// «1 500» y «14 000»: el espacio también separa miles, salvo en «a las 4 500 invitados» o «el 13 500»
const CON_ESPACIO = "(?<!\\b(?:a las?|el|dia|at|on)\\s)\\d{1,3}(?:[\\s'\\u2019]\\d{3})+(?!\\d)(?:[.,]\\d{1,2}(?!\\d))?(?!\\s*(?:invitad|persona|guests|people))";
export function montosEn(p, ocupado = () => false) {
  const out = [];
  const libre = (a, b) => !ocupado(a, b) && !out.some((x) => a < x.fin && b > x.desde);
  const pon = (m, v, mas) => {
    const cruda = m[0].replace(/[\s.,]+$/, ""), ini = m.index + m[0].match(/^\s*/)[0].length, fin = m.index + cruda.length;
    if (!Number.isFinite(v) || !libre(ini, fin)) return;
    const antes = p.slice(0, ini).match(/(?:\b(?:por|en|con|de|a|son|for|of|with|at|unos|como)\s+)$/)?.[0] || "";
    out.push({ desde: ini - antes.length, ini, fin, v: cent(v), ...mas });
  };
  for (const m of p.matchAll(/\b(\d{1,3})\s*(?:%|por ciento\b|percent\b)/g)) pon(m, +m[1], { pct: true });
  for (const m of p.matchAll(new RegExp(`(?:(${SIGNO})\\s*)?(-\\s?)?(${CON_ESPACIO}|\\d[\\d.,]*)\\s*(?:(mil(?:es)?|k|millon(?:es)?|thousand|grand|million)\\b)?(?:\\s+((?:${PAL})(?:\\s+(?:y\\s+)?(?:${PAL}))*|\\d{3})\\b(?!\\s*(?:mil|k|invitad|persona|guests|people)\\b|[.,/]?\\d))?(\\s*${MONEDA}\\b)?`, "g"))) {
    // ni a mitad de una palabra o de otro número, ni «zona 10», «salón 5», «km 14»
    const ini = m.index, ant = p[ini - 1] || " ", num = m[3].replace(/[.,]+$/, "");
    if (/[a-z\d.,/:-]/.test(ant) || !/^\d/.test(num)) continue;
    const unidad = MILES[m[4]] || 0, bruto = !m[1] && !unidad && !m[6] && !/[.,\s'\u2019]/.test(num);
    if (bruto && /(?:\b(?:zona|km|kilometro|nivel|piso|salon|calle|avenida|av|casa|lote|no|numero|zone|room|floor)\.?|#)\s*$/.test(p.slice(0, ini))) continue;
    let v = valor(num) * (unidad || 1), corta = "";
    if (m[5] && unidad) { const r = /^\d/.test(m[5]) ? +m[5] : palabrasNumero(m[5], true); if (r < unidad) v += r; else corta = m[5]; } else if (m[5]) corta = m[5];
    const trozo = corta ? { 0: m[0].slice(0, m[0].indexOf(corta, m[0].indexOf(num) + num.length)), index: ini } : m;
    pon(trozo, m[2] ? -v : v, { bruto });
  }
  for (const m of p.matchAll(new RegExp(`\\b(?:${PAL})(?:\\s+(?:y\\s+|and\\s+)?(?:${PAL}))*\\b(\\s+(?:de\\s+)?${MONEDA})?`, "g"))) pon(m, palabrasNumero(m[1] ? m[0].slice(0, -m[1].length) : m[0], !!m[1]));
  for (const m of p.matchAll(/\b(?:la mitad|half)\b/g)) pon(m, 50, { pct: true });
  return out.sort((a, b) => a.ini - b.ini);
}

// ── nombres ──
const COMUNES = new Set(("a al ante con contra de del desde donde e el en entre es esta este ha han hasta la las le les lo los me mi mis muy no nos o para pero por que quien se si sin sobre son su sus te toda todo tu un una uno unos y ya hoy ayer dia dias manana mes meses semana ano anos hora boda bodas fiesta evento eventos quince pago pagos pagado abono anticipo adelanto total mil todo resto cliente clientes cuanto cuando como cual tengo hay debe deben debo dame dime va van voy ir hacer reserva reservas agenda nueva nuevo cita " +
  "the of for from to in on at and my i is are do does what who how much when where paid payment owe owes have wedding party event booking new me").split(" "));
const palabras = (s) => [...s.matchAll(/[^\s,.;:()¡!¿?«»"“”/&+]+/g)].map((m) => ({ w: m[0], ini: m.index, fin: m.index + m[0].length }));
const PARTICULA = new Set("y e de del la las los el and san santa da do von".split(" "));
/** Lista de nombres únicos (clientes o equipo) lista para buscar. */
export function indice(lista) {
  const m = new Map();
  for (const { id, nombre } of lista) {
    const p = llano(nombre || "").replace(/\s+/g, " ").trim(); if (!p) continue;
    const x = m.get(p) || { nombre, plano: p, toks: palabras(p).map((x) => x.w).filter((w, i, t) => t.length === 1 || !PARTICULA.has(w)), ids: [] };
    x.ids.push(id); m.set(p, x);
  }
  return [...m.values()];
}
/** ¿Se parecen salvo una letra (cambiada, de más, de menos o dos invertidas)? */
const casiIgual = (a, b) => {
  if (Math.abs(a.length - b.length) > 1 || a.length < 5) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const ra = a.slice(i), rb = b.slice(i);
  return ra.slice(1) === rb.slice(1) || ra.slice(1) === rb || ra === rb.slice(1) || (ra[0] === rb[1] && ra[1] === rb[0] && ra.slice(2) === rb.slice(2));
};
const casa = (ws, n, suelta) => {
  const vale = (w, t) => (w === t ? 10 : !suelta || COMUNES.has(w) ? 0 : w.length >= 4 && t.startsWith(w) ? 6 : casiIgual(w, t) ? 5 : 0);
  let mejor = null;
  for (let i = 0; i < ws.length; i++) {
    const usados = new Set(); let puntos = 0, reales = 0, fin = -1;
    for (let j = i; j < ws.length; j++) {
      let k = -1, v = 0; for (let t = 0; t < n.toks.length; t++) if (!usados.has(t)) { const x = vale(ws[j].w, n.toks[t]); if (x > v) { v = x; k = t; } }
      if (k < 0) { if (fin >= 0 && PARTICULA.has(ws[j].w) && n.plano.includes(ws[j].w)) continue; break; }
      usados.add(k); fin = j; puntos += v; if (!COMUNES.has(ws[j].w) && !/^\d+$/.test(ws[j].w)) reales += 1;
    }
    if (fin < 0) continue;
    const todo = usados.size === n.toks.length;
    // una palabra corriente («día», «boda») no nombra a nadie, salvo que esté el nombre entero
    if (!reales && !(todo && n.toks.length > 1)) continue;
    const total = puntos + (todo ? 5 : 0);
    if (!mejor || total > mejor.puntos) mejor = { puntos: total, ini: ws[i].ini, fin: ws[fin].fin, todo, n: usados.size };
  }
  return mejor;
};
/** Los nombres que mejor casan con el texto: [{nombre, ids, ini, fin, todo, flojo}]. Más de uno = hay que preguntar; flojo = solo se parece. */
export function nombresEn(p, idx, ocupado = () => false) {
  const ws = palabras(p).filter((w) => !ocupado(w.ini, w.fin));
  for (const suelta of [false, true]) {
    const r = idx.map((n) => ({ ...casa(ws, n, suelta), nombre: n.nombre, toks: n.toks, ids: n.ids })).filter((x) => x.puntos);
    if (r.length) { const max = Math.max(...r.map((x) => x.puntos)); return r.filter((x) => x.puntos === max).map((x) => ({ ...x, flojo: suelta })); }
  }
  return [];
}

// ── tipos de evento ──
// [palabras que lo nombran, cómo se busca entre tus tipos, ¿la palabra se anota aparte si se usa un tipo general?]
const FAMILIAS = [
  [/\b(?:boda|matrimonio|casamiento|wedding)\b/, ["boda", "matrimonio", "casamiento", "wedding"]],
  [/\b(?:(?:los|sus|unos)\s+(?:15|xv|quince)|(?:15|xv|quince)\s+anos|xv|quincean(?:era|ero)|quinces|sweet (?:15|16|sixteen)|quince(?=\s+de\s+[a-z]{3}))\b/, ["quince", "xv"]],
  [/\b(?:fiesta|party|bautizo|bautismo|cumple(?:anos)?|baby shower|(?:primera )?comunion|aniversario|despedida(?: de solter[oa])?|pedida(?: de mano)?|birthday|baptism|christening|anniversary)\b/, ["fiesta", "social"]],
  [/\b(?:corporativo|conferencia|congreso|convencion|lanzamiento|corporate|conference|launch)\b/, ["corporativ", "conferencia", "empresa", "corporate"]],
  [/\b(?:graduacion|sesion(?: de fotos)?|concierto|desfile|comercial|videoclip|evento|graduation|photo ?shoot|session|concert|event)\b/, ["otro"]],
];
export function tipoEn(p, tipos, ocupado = () => false) {
  const libre = (m) => m && !ocupado(m.index, m.index + m[0].length);
  const lista = tipos.map((t) => ({ key: t.key, plano: llano(t.nombre || t.key), otro: llano(t.key) })).sort((a, b) => b.plano.length - a.plano.length);
  const pieza = (m, key, nota) => ({ desde: m.index, ini: m.index, fin: m.index + m[0].length, key, nota: nota ? m[0] : "" });
  for (const t of lista) for (const n of new Set([t.plano, t.otro])) {
    if (n.length < 3 || n === "otro" || n === "other") continue;
    const m = p.match(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![a-z0-9])`)); if (libre(m)) return pieza(m, t.key);
  }
  for (const [re, claves] of FAMILIAS) {
    const m = p.match(re); if (!libre(m)) continue;
    const t = lista.find((x) => claves.some((c) => x.plano.includes(c) || x.otro.includes(c)));
    return pieza(m, t?.key, !claves.some((c) => m[0].includes(c)) && !/^(?:fiesta|party|evento|event|xv|15|los 15|15 anos|corporate)$/.test(m[0]) && !claves.includes("quince"));
  }
  return null;
}

// ── la frase entera ──
const PAGO = {
  es: /\b(?:(?:me|nos)\s+(?:ha\s+|han\s+|acaba(?:n)? de\s+)?(?:pag(?:o|aron|ado|ar)|di(?:o|eron)|dado|dejo|dejaron|deposit(?:o|aron|ado)|transfiri(?:o|eron)|transferido|abon(?:o|aron|ado)|entreg(?:o|aron|ado)|cancel(?:o|aron|ado)|mand(?:o|aron)|pas(?:o|aron)|liquid(?:o|aron)|cay(?:o|eron))|(?:ya|termino de|terminaron de)\s+pag(?:o|aron|ar)|(?:abono|abonaron|deposito|depositaron|liquido|liquidaron|saldo su cuenta|transfirio|transfirieron)|recibi(?:mos)?|cobre|cobramos|pago|abonos?|anticipo|adelanto|pagaron)\b/,
  en: /\b(?:paid(?: me| us)?|pays(?: me| us)?|gave me|gave us|sent me|sent us|transferred(?: me| us)?|payment|deposit(?:ed)?|got|received|collected)\b/,
};
const NOPAGO = { es: /\b(?:no\s+(?:me\s+|nos\s+)?(?:ha\s+|han\s+)?pag|va(?:n)? a (?:pagar|dar|depositar)|(?:pagara|pagaran|depositara)\b|falta(?:n)? (?:por )?pagar|debe(?:n)?\b)/, en: /\b(?:not paid|hasn'?t|haven'?t|didn'?t|will pay|going to pay|owes?)\b/ };
const TODO = /\b(?:todo|completo|completa|el resto|lo que (?:falta(?:ba)?|debia|debian|restaba|quedaba)|(?:termino|terminaron|acabo|acabaron) de pagar|liquid(?:o|aron)|el saldo|saldo su cuenta|in full|the rest|everything|the balance|the remaining)\b/;
const PREGUNTA = { es: /^[\s¿]*(?:y\s+)?(?:a |de |en |con |para )?(?:que|quien(?:es)?|cuant[oa]s?|cuando|donde|como|cual(?:es)?|(?:hay|tengo|tenemos)(?!\s+una?\b)|estoy|estamos|dime|muestra(?:me)?|ver|busca(?:r|me)?|ensena(?:me)?)\b/, en: /^\s*(?:who|what|when|where|how|which|do|does|am|is|are|show|find|any|whats|what's)\b/ };
const NUEVA = { es: /^\s*(?:quiero |hay que |necesito |puedes )?(?:(?:nueva?|hacer|haz|crear?|agregar?|anotar?|anotame|apuntar?|apuntame|registrar?|agendar|agendame|agenda|reservar|reservame|reserva|apartar?|apartame|programar?)\s+(?:una? |la |el )?)+(?:nueva )?(?:reserva(?:cion)?\b)?/, en: /^\s*(?:please )?(?:(?:new|add|create|book|schedule|save|make)\s+(?:an? |the )?)+(?:new )?(?:booking\b|reservation\b)?/ };
const V = {
  metas: { es: /\b(?:como (?:voy|vamos|va el mes|va el ano)|metas?|voy bien|cuanto (?:llevo|llevamos|he (?:vendido|ganado|reservado|hecho|facturado))|objetivos?)\b/, en: /\b(?:how am i doing|how are we doing|goals?|on track|how much have i (?:made|sold|earned|booked)|targets?)\b/ },
  debo: { es: /\b(?:debo|debemos|deudas? (?:con|al|del|de mi) equipo|pagos? (?:a|al|del|de mi) equipo|pagar(?:le)? (?:al?|mi) equipo|pagar(?:les)? a todos|equipo)\b/, en: /\b(?:i owe|do i owe|we owe|pay (?:the|my) team|team)\b/ },
  pagarA: { es: /\b(?:(?:ya )?(?:le |les )?(?:pague|pagar|pagarle|pagale|pagamos|deposite|depositarle|transferi|transferirle)\s+(?:.*\s)?a)\b/, en: /\b(?:i paid|pay|paying|paid)\b/ },
  deben: { es: /\b(?:me debe(?:n)?|nos deben?|por cobrar|cobrar|falta(?:n)? (?:por )?(?:cobrar|pagar)|pendientes? de (?:pago|cobro)|saldos?|no (?:me |nos )?(?:ha |han )?pag(?:o|aron|ado)|cobros?)\b/, en: /\b(?:owes? (?:me|us)|unpaid|outstanding|left to collect|not paid|hasn'?t paid|haven'?t paid|didn'?t pay|balance)\b/ },
  agenda: { es: /\b(?:que (?:tengo|tenemos|hay|sigue|viene|toca)|tengo|tenemos|agenda|eventos|bodas|libres?|ocupad[oa]s?|disponibles?|calendario|proxim[oa]s? (?:evento|boda|fiesta)|sigue|pendientes?)\b/, en: /\b(?:what do i have|do i have|anything|schedule|agenda|events|weddings|free|busy|available|calendar|next event|coming up|whats next|what's next)\b/ },
  sigue: { es: /\b(?:que sigue|que viene|proxim[oa] (?:evento|boda|fiesta|reserva)|siguiente (?:evento|boda))\b/, en: /\b(?:next (?:event|wedding|booking)|coming up|what'?s next)\b/ },
  asigna: { es: /\b(?:va|van|ira|iran|agrega(?:r)?|asigna(?:r)?|pon(?:er)?|manda(?:r)?|lleva(?:r)?|suma(?:r)?|apunta(?:r)?)\b/, en: /\b(?:goes|going|add|assign|put|send|joins?)\b/ },
  gestion: { es: /^\s*(?:quiero |hay que |puedes )?(?:cancel(?:a|ar|o|aron)|borra(?:r)?|elimina(?:r)?|quita(?:r)?|cambia(?:r)?|mueve|mover|pospon(?:er)?|edita(?:r)?|abre|abrir|ver)\b/, en: /^\s*(?:cancel|delete|remove|change|move|postpone|edit|open|view)\b/ },
  ayuda: { es: /^[\s¿]*(?:ayuda(?:me)?|hola|buen[oa]s(?: dias| tardes| noches)?|gracias|que puedes hacer|que sabes hacer|como funcionas?|como (?:se )?us[ao](?: esto)?)[\s?!.]*$/, en: /^\s*(?:help|hi|hello|thanks?(?: you)?|what can you do|how does this work)[\s?!.]*$/ },
  pasado: { es: /\b(?:tuve|tuvimos|hubo|hice|hicimos|trabaje|fue|fueron|pasad[oa]|vendi|gane|cobre|anterior)\b/, en: /\b(?:did i|had|was|were|last|previous|past)\b/ },
};
const ANTES_ANT = /\b(?:anticipo|adelant\w*|abon\w*|dieron|dio|dejaron|dejo|entregaron|entrego|pagaron|pago|pagado|sena|enganche|deposit\w*|transfiri\w*|recibi\w*|a cuenta|cancelaron|cancelo|gave|paid|advance|down payment|upfront|retainer|got|received)\b[^,;]*$/;
const TRAS_ANT = /^\s*(?:de|como|por|en|as|is|for)?\s*(?:el |un |the |a |an )?\b(?:anticipo|adelanto|adelantad\w*|abono|entrada|enganche|sena|deposito|deposit|down|advance|upfront|retainer|a cuenta|ya pagad\w*)\b(?!\s*(?:de|es|:)?\s*(?:q|\$)?\.?\s*(?:\d|mil|dos|tres|cuatro|cinco))/;
const ANTES_RESTA = /\b(?:faltan?|restan?|quedan?|quedando|deben?|saldo|pendientes?|owes?|remaining|left)\b[^,;]*$/, TRAS_RESTA = /^\s*(?:de\s+)?(?:saldo|pendientes?|por pagar|left|remaining|to go)\b/;
const COMPLETA = /\b(?:pagad[oa] complet\w*|ya (?:esta |quedo )?pagad[oa]|pagaron todo|pago todo|todo pagado|pagad[oa] tod[oa]|fully paid|paid in full|all paid)\b/;
// dentro de una reserva: palabras que cierran un nombre, y las que no dicen nada en los bordes de un trozo
const CIERRA = { es: /^(?:me|nos|ya|total|anticipo|adelanto|abono|precio|cuesta|costo|cobro|cobre|vale|dieron|dio|dejaron|dejo|pagaron|pago|pagado|pagada|faltan?|quedan?|restan?|deben?|tel|telefono|cel|celular|whatsapp|sera|es|son|hay|invitados|personas|tengo|tenemos|a\s?las)$/, en: /^(?:they|he|she|gave|paid|total|deposit|price|costs?|advance|down|payment|phone|with|guests|people|i|have|is)$/ };
const INTRO = new Set("de del para con a of for from with by to entre".split(" ")), EN_LUGAR = new Set(["en", "at", "in"]);
const BORDE = new Set("y e and de del con por para a en el la un una of the for on at in with nueva nuevo new hacer mi mis que esta este".split(" "));

/** Mayúsculas a lo que se escribió todo en minúsculas: «camila y jorge» -> «Camila y Jorge». */
export const titulo = (s) => (s !== s.toLowerCase() ? s : s.replace(/[^\s]+/g, (w, i) => (i && /^(?:y|e|de|del|la|las|los|el|en|and|of|the)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1))));

/** Trozos de texto que no son fechas, montos ni horas: [{ini, fin, txt, intro}] */
function trozos(texto, p, piezas, cierra) {
  const out = []; let t = null;
  const corta = () => {
    if (!t) return;
    const ws = t.ws; while (ws.length && BORDE.has(ws[ws.length - 1].w)) ws.pop();
    while (ws.length && (ws[0].w === "la" || ws[0].w === "el" || ws[0].w === "mi" || ws[0].w === "una") && texto[ws[0].ini] === p[ws[0].ini] && ws.length > 1) ws.shift();
    if (ws.length && /\p{L}/u.test(ws.map((x) => x.w).join(""))) { const ini = ws[0].ini, fin = ws[ws.length - 1].fin; out.push({ ini, fin, intro: t.intro, txt: titulo(texto.slice(ini, fin).replace(/[.\s]+$/, "")) }); }
    t = null;
  };
  let antes = 0;
  for (const m of p.matchAll(/[^\s,;()¡!¿?«»"“”\n]+/g)) {
    const w = { w: m[0].replace(/[.:]+$/, ""), ini: m.index, fin: m.index + m[0].length };
    const enPieza = piezas.some((x) => w.ini < x.fin && w.fin > x.desde), salto = /[,;()¡!¿?\n]/.test(p.slice(antes, w.ini)) || piezas.some((x) => x.desde >= antes && x.fin <= w.ini);
    antes = w.fin;
    if (salto) corta();
    if (enPieza || !w.w) { corta(); continue; }
    if (cierra.test(w.w)) { corta(); continue; }
    if (EN_LUGAR.has(w.w)) { corta(); t = { intro: "en", ws: [] }; continue; }
    if (INTRO.has(w.w) && (!t || !t.ws.length || (t.intro === "en" && w.w === "para"))) { corta(); t = { intro: w.w, ws: [] }; continue; }
    (t ||= { intro: "", ws: [] }).ws.push(w);
  }
  corta();
  return out;
}

/**
 * entender(texto, ctx) -> { intencion, piezas, … }
 * ctx = { hoy, es, eventos: [{id, fecha, tipo, falta}], clientes: indice(…), equipo: indice(…), tipos: [{key, nombre}], vivo }
 * vivo: se está escribiendo todavía; un número suelto al final aún no cuenta (puede que siga «mil» o «pm»).
 * intencion: vacio | pago | reserva | debo | deben | agenda | cliente | asignar | metas | ayuda | nada
 */
export function entender(texto, ctx) {
  const a = leer(texto, ctx, ctx.es ? "es" : "en");
  if (a.intencion !== "nada") return a;
  const b = leer(texto, ctx, ctx.es ? "en" : "es");       // se puede escribir en el otro idioma
  return b.intencion !== "nada" ? b : a;
}

function leer(texto, ctx, idi) {
  const p = llano(texto), { hoy, eventos } = ctx, porId = ctx.porId || new Map(eventos.map((e) => [e.id, e]));
  if (!p.trim()) return { intencion: "vacio", piezas: [] };
  const dice = (k) => V[k][idi].test(p);
  if (dice("ayuda")) return { intencion: "ayuda", piezas: [] };
  const marca = /[¿?]/.test(p), tomado = [];
  const ocupado = (a, b) => tomado.some((x) => a < x.fin && b > x.desde);
  const toma = (l) => { for (const x of l) tomado.push(x); return l; };

  // 1. nombres completos (así «Marta y Julio» no se toma por un mes) 2. tipo 3. fechas 4. horas 5. personas y teléfono 6. dinero
  const enteros = nombresEn(p, ctx.clientes).filter((x) => x.todo && x.n > 1);
  if (enteros.length) toma([{ desde: enteros[0].ini, ini: enteros[0].ini, fin: enteros[0].fin }]);
  const tipo = tipoEn(p, ctx.tipos, ocupado); if (tipo) toma([tipo]);
  const atras = dice("pasado") && (marca || PREGUNTA[idi].test(p));
  let fechas = fechasEn(p, hoy, { en: idi === "en", atras, texto, ocupado });
  const invitados = [...p.matchAll(/\b(\d{1,5})\s*(?:invitad[oa]s?|personas?|pax|guests?|people)\b/g)].map((m) => ({ desde: m.index, ini: m.index, fin: m.index + m[0].length, n: +m[1] }));
  const fono = [...p.matchAll(/(?:\b(?:tel(?:efono)?|cel(?:ular)?|whatsapp|phone)\b\.?:?\s*(?:es\s+)?(\+?\d[\d\s-]{6,}\d))|\b(\d{4}-\d{4})\b|\b([2-7]\d{7})\b/g)].map((m) => ({ desde: m.index, ini: m.index, fin: m.index + m[0].length, txt: (m[1] || m[2] || m[3]).trim() }));
  const verbo = p.match(PAGO[idi]), pregunta0 = marca || PREGUNTA[idi].test(p);
  const hayMes = dice("agenda") || dice("metas") || dice("deben") || /\bcuant/.test(p);
  // un mes suelto solo es un mes en una pregunta, o si no hay nada más escrito; si no, puede ser Julio
  const soloMes = (f) => !p.slice(0, f.desde).replace(/[\s¿?]/g, "") && !p.slice(f.fin).replace(/[\s?!.]/g, "");
  fechas = toma(fechas.filter((f) => !f.suelto || pregunta0 || hayMes || soloMes(f)));
  const horas = toma(horasEn(p, ocupado)); toma(invitados); toma(fono);
  let montos = montosEn(p, ocupado);
  // el «mil» de un nombre conocido no es dinero, y un número a medio escribir todavía no se sabe qué es
  if (ctx.vivo) { const fin = p.length; montos = montos.filter((m) => !(m.bruto && m.fin === fin)); fechas = fechas.filter((f) => !(f.fin === fin && /\d$/.test(p) && !f.exacta && !/[/-]\d{1,2}$/.test(p))); }
  const positivos = montos.filter((m) => !m.pct && m.v > 0);
  const pregunta = marca || (PREGUNTA[idi].test(p) && !positivos.length);

  // clientes y equipo que se nombran
  const clientes = nombresEn(p, ctx.clientes, (a, b) => tomado.slice(enteros.length ? 1 : 0).some((x) => a < x.fin && b > x.desde) || montos.some((x) => !x.bruto && a < x.fin && b > x.ini));
  const equipo = nombresEn(p, ctx.equipo, (a, b) => ocupado(a, b));
  const ids = [...new Set(clientes.flatMap((c) => c.ids))];
  const exacta = fechas.find((f) => f.fecha), mes = fechas.find((f) => f.mes), rango = fechas.find((f) => f.rango), mala = fechas.find((f) => f.mala);
  const enFecha = exacta ? ids.filter((i) => porId.get(i)?.fecha === exacta.fecha) : [];

  const base = [...fechas.filter((f) => !f.mala).map((f) => ({ ini: f.ini, fin: f.fin, clase: "fe" })), ...horas.map((h) => ({ ini: h.ini, fin: h.fin, clase: "fe" }))];
  const pe = (l) => l.slice(0, 1).map((x) => ({ ini: x.ini, fin: x.fin, clase: "pe" }));
  const fin = (r, extra = []) => {
    const l = [...extra, ...base].filter((x) => x.fin > x.ini).sort((a, b) => a.ini - b.ini), piezas = [];
    for (const x of l) if (!piezas.length || x.ini >= piezas[piezas.length - 1].fin) piezas.push(x);
    return { ...r, piezas };
  };
  const cerca = (l) => [...l].sort((x, y) => { const d = (i) => { const n = (Date.parse(porId.get(i)?.fecha) - Date.parse(hoy)) / DIA_MS; return n >= 0 ? n : 5000 - n; }; return d(x) - d(y); });
  const deCliente = () => fin({ intencion: "cliente", ids: cerca(enFecha.length ? enFecha : ids), socios: !clientes.length || (equipo[0]?.puntos || 0) === clientes[0].puntos ? equipo.flatMap((x) => x.ids) : [], posible: !!tipo && !pregunta }, clientes.length ? pe(clientes) : pe(equipo));

  // ── reserva nueva ──
  const nueva = p.match(NUEVA[idi]), pideNueva = !!nueva && !(/^\s*agenda\b/.test(p) && /^\s*agenda(?:\s+(?:de|del|para|en))?\s*$/.test(p.slice(0, fechas[0]?.ini ?? 0).replace(/\s(?:el|la|este|esta)\s*$/, " "))) && p.trim() !== "agenda";
  const total = positivos.some((m) => !ANTES_ANT.test(p.slice(0, m.ini)) && !TRAS_ANT.test(p.slice(m.fin)));
  const pagoAntes = verbo && tipo && verbo.index < tipo.ini, conocido = clientes.length > 0;
  const suTrozo = conocido && !clientes[0].flojo && trozos(texto, p, [...tomado.slice(enteros.length ? 1 : 0), ...montos, ...(nueva ? [{ desde: 0, fin: nueva[0].trimEnd().length }] : [])], CIERRA[idi]).find((x) => x.ini < clientes[0].fin && x.fin > clientes[0].ini);
  const cubre = (l) => !!suTrozo && palabras(p.slice(suTrozo.ini, suTrozo.fin)).every((w) => COMUNES.has(w.w) || l.some((c) => c.toks.includes(w.w))), yaEsta = cubre(clientes);
  let esReserva = false;
  const sumaGente = equipo.length && !equipo[0].flojo && !total && dice("asigna") && (cubre([...clientes, ...equipo]) || (!tipo && exacta && eventos.some((e) => e.fecha === exacta.fecha)));
  if (!pregunta && !sumaGente && !dice("gestion") && !(NOPAGO[idi].test(p) && !total)) {
    if (tipo || pideNueva) {
      if (pagoAntes && !pideNueva) esReserva = false;
      else if (exacta || mes || mala || rango) esReserva = !(yaEsta && enFecha.length && !total);
      else esReserva = !yaEsta || total || (pideNueva && !verbo && !clientes[0].todo);
    } else esReserva = !!exacta && total && !verbo?.index && !conocido && !equipo.length && !!p.slice(0, exacta.desde).trim();
  }
  if (esReserva) return fin(...reserva(texto, p, { ctx, idi, tipo, nueva: pideNueva ? nueva : null, fechas, exacta, mes, mala, horas, invitados, fono, montos, clientes }));

  // ── equipo: «le pagué a Marcela», «Esteban va a la boda de Ana» ──
  const deEquipo = equipo.length && (!conocido || equipo[0].puntos >= clientes[0].puntos);
  if (equipo.length && dice("debo")) return fin({ intencion: "debo", socios: equipo.flatMap((x) => x.ids) }, pe(equipo));
  if (deEquipo && dice("pagarA")) return fin({ intencion: "debo", socios: equipo.flatMap((x) => x.ids), pagar: true }, [...pe(equipo), ...positivos.slice(0, 1).map((m) => ({ ini: m.ini, fin: m.fin, clase: "de" }))]);
  if (equipo.length && !pregunta && !verbo && dice("asigna")) {
    const otros = nombresEn(p, ctx.clientes, (a, b) => ocupado(a, b) || equipo.some((x) => a < x.fin && b > x.ini)), suyos = otros.flatMap((c) => c.ids);
    const l = exacta ? (suyos.length ? suyos.filter((i) => porId.get(i)?.fecha === exacta.fecha) : eventos.filter((e) => e.fecha === exacta.fecha).map((e) => e.id)) : suyos;
    if (l.length || suyos.length) return fin({ intencion: "asignar", socios: equipo.flatMap((x) => x.ids), ids: cerca(l.length ? l : suyos) }, [...pe(equipo), ...pe(otros)]);
  }

  // ── pago de un cliente ──
  const niega = NOPAGO[idi].test(p), hayTodo = TODO.test(p) && !!verbo;
  if (!pregunta && !niega && !dice("gestion") && ((verbo && (montos.length || hayTodo || conocido || !p.slice(0, verbo.index).trim())) || (conocido && positivos.length && !exacta))) {
    const tras = verbo ? montos.filter((m) => m.ini >= verbo.index) : [], m = tras.find((x) => !x.pct) || montos.find((x) => !x.pct) || tras[0] || montos[0];
    let l = ids; const afina = (f) => { const x = l.filter((i) => f(porId.get(i))); if (x.length) l = x; };
    if (l.length > 1) { afina((e) => e?.falta > 0); if (tipo?.key) afina((e) => e?.tipo === tipo.key); if (exacta) afina((e) => e?.fecha === exacta.fecha); if (mes) afina((e) => e?.fecha.startsWith(`${mes.mes.year}-${String(mes.mes.month + 1).padStart(2, "0")}`)); }
    // «me pagaron 3 mil de la boda del sábado»: sin nombre, el evento de ese día
    if (!conocido && exacta && (tipo || /\b(?:del|de el|of the)\s*$/.test(p.slice(0, exacta.ini)))) l = eventos.filter((x) => x.fecha === exacta.fecha && x.falta > 0 && (!tipo?.key || x.tipo === tipo.key)).map((x) => x.id);
    // dos pagos en una frase: se anota el primero y se dice cuál queda
    const otro = conocido && montos.filter((x) => !x.pct).length > 1 ? nombresEn(p, ctx.clientes, (a, b) => ocupado(a, b) || clientes.some((x) => a < x.fin && b > x.ini)).find((x) => !x.flojo && !clientes.some((y) => y.nombre === x.nombre)) : null;
    const quien = conocido || l.length ? "" : (() => { const t = trozos(texto, p, [...tomado, ...montos, ...(verbo ? [{ desde: verbo.index, fin: verbo.index + verbo[0].length }] : [])], /^(?:me|nos|ya|hoy|todo|completo|resto|que|faltaba|faltaban|falta|faltan|lo|los|las|quetzales|efectivo|transferencia|cheque|deposito|tarjeta|cash|cheque|check|they|he|she|us|full|rest)$/).filter((x) => x.intro !== "en"); return t.find((x) => verbo && x.fin <= verbo.index) || t.find((x) => x.intro) || t[0]; })();
    return fin({ intencion: "pago", ids: cerca(l), nombre: quien?.txt || "", otro: otro?.nombre || "", monto: m && !m.pct && m.v > 0 ? m.v : null, pct: m?.pct ? m.v : null, todo: hayTodo && !(m && !m.pct && m.v > 0) }, [...pe(clientes), ...(quien ? [{ ini: quien.ini, fin: quien.fin, clase: "pe" }] : []), ...(m && m.v > 0 ? [{ ini: m.ini, fin: m.fin, clase: "di" }] : [])]);
  }

  // ── preguntas ──
  if (dice("gestion") && conocido) return deCliente();
  if (dice("metas")) return fin({ intencion: "metas", mes: mes?.mes || null });
  if (dice("debo")) return fin({ intencion: "debo", socios: [] });
  if (dice("deben") || niega) return conocido ? deCliente() : fin({ intencion: "deben", mes: mes?.mes || null });
  if (conocido && !(equipo[0]?.puntos > clientes[0].puntos)) return deCliente();
  if (equipo.length && !(exacta || mes || rango)) return fin({ intencion: "debo", socios: equipo.flatMap((x) => x.ids) }, pe(equipo));
  if (dice("sigue") && !fechas.length) return fin({ intencion: "agenda", sigue: true });
  if (exacta || mes || rango) {
    // «el 10 de diciembre» sin año: si ese día ya pasó y hubo algo, es ese; si no, el que viene
    let f = exacta?.fecha; if (f && exacta.md && !exacta.exacta && !atras) { const ido = delAnio(...exacta.md, hoy, true); if (ido && ido > suma(hoy, -92) && !eventos.some((e) => e.fecha === f) && eventos.some((e) => e.fecha === ido)) f = ido; }
    return fin(f ? { intencion: "agenda", fecha: f } : rango ? { intencion: "agenda", rango: rango.rango, nombre: rango.nombre } : { intencion: "agenda", mes: mes.mes });
  }
  if (mala) return fin({ intencion: "agenda", mala: texto.slice(mala.ini, mala.fin) });
  if (dice("agenda")) return fin({ intencion: "agenda", mes: null });
  return fin({ intencion: "nada" });
}

function reserva(texto, p, { ctx, idi, tipo, nueva, fechas, exacta, mes, mala, horas, invitados, fono, montos, clientes }) {
  // dinero: qué es el total, qué ya dieron y qué falta
  const corte = (m) => Math.max(0, ...[...fechas, ...horas, ...invitados, ...montos].filter((x) => x.fin <= m.ini).map((x) => x.fin));
  let total = null, anticipo = null, resta = null, pct = null; const marcas = [];
  const chico = (m) => m.bruto && m.v < 100;                                               // un número chico suelto no es el precio
  for (const m of montos) {
    if (!(m.v > 0)) continue;
    const antes = p.slice(corte(m), m.ini), tras = p.slice(m.fin, m.fin + 30), ant = TRAS_ANT.test(tras) || (ANTES_ANT.test(antes) && !(TRAS_RESTA.test(tras) || ANTES_RESTA.test(antes)));
    if (m.pct) { if (pct === null) { pct = m.v; marcas.push({ ini: m.ini, fin: m.fin, clase: "di" }); } continue; }
    if (chico(m) && !ant) continue;
    if (ant && anticipo === null) { anticipo = m; marcas.push({ ini: m.ini, fin: m.fin, clase: "di" }); }
    else if (!ant && (ANTES_RESTA.test(antes) || TRAS_RESTA.test(tras)) && resta === null) { resta = m; marcas.push({ ini: m.ini, fin: m.fin, clase: "de" }); }
    else if (total === null) { total = m; marcas.push({ ini: m.ini, fin: m.fin, clase: "de" }); }
    else if (anticipo === null && m.v <= total.v) { anticipo = m; marcas.push({ ini: m.ini, fin: m.fin, clase: "di" }); }
  }
  let t = total?.v ?? null, a = anticipo?.v ?? null;
  if (t === null && a !== null && resta) t = cent(a + resta.v);
  if (t !== null && a === null && resta) a = Math.max(0, cent(t - resta.v));
  if (t !== null && a === null && pct !== null) a = cent(t * pct / 100);
  if (t !== null && a === null && COMPLETA.test(p)) a = t;

  // cliente y lugar: lo que queda del texto
  const entero = clientes.find((c) => c.todo && c.n > 1);
  const quitar = [...fechas, ...horas, ...invitados, ...fono, ...montos.filter((m) => !chico(m)), ...(tipo ? [tipo] : []), ...(nueva ? [{ desde: 0, fin: nueva[0].trimEnd().length }] : []), ...(entero ? [{ desde: entero.ini, fin: entero.fin }] : [])];
  let ts = trozos(texto, p, quitar, CIERRA[idi]);
  const ex = ts.findIndex((x) => x.intro === "en"); let lugar = ex >= 0 ? { ...ts[ex] } : null, quien = entero ? { ini: entero.ini, fin: entero.fin, txt: entero.nombre } : null;
  if (lugar) {
    // «Finca Real, zona 10»: la zona es parte del lugar
    const z = ts[ex + 1]; if (z && !z.intro && /^\s*,\s*$/.test(p.slice(lugar.fin, z.ini)) && /^(?:zona|km|kilometro|nivel|calle|avenida|carretera|salon|\d+)\b/.test(p.slice(z.ini))) { lugar.fin = z.fin; lugar.txt = `${lugar.txt}, ${z.txt}`; ts = ts.filter((x) => x !== z); }
  }
  if (!quien) {
    const c = ts.filter((x) => x.intro !== "en"), desde = tipo?.fin ?? nueva?.[0].length ?? 0;
    quien = c.find((x) => x.ini >= desde && x.intro && p.slice(desde, x.ini).trim().split(/\s+/).length <= 2) || c.find((x) => x.ini >= desde && !p.slice(desde, x.ini).replace(/[\s,:]|\b(?:de|del|la|el|los|para)\b/g, "")) || c.find((x) => x.intro) || c[0] || null;
    // «boda en Casa Nogal de Ana y Luis»: el nombre quedó pegado al lugar
    const pegado = !quien && lugar?.txt.match(/^(.+?) (?:de|para|of|for) (.+ (?:y|e|and) .+)$/);
    if (pegado) { const i = texto.indexOf(pegado[2], lugar.ini); if (i >= 0) { quien = { ini: i, fin: lugar.fin, txt: pegado[2] }; lugar = { ...lugar, fin: lugar.ini + pegado[1].length, txt: pegado[1] }; } }
    // «boda civil de Eva», «cumpleaños 50 de Raúl»
    const mas = quien?.txt.match(/^(?:civil|religios[oa]|[ií]ntim[oa]|sorpresa|infantil|\d+(?= de ))\s+(?:de\s+)?/i); if (mas) quien = { ...quien, ini: quien.ini + mas[0].length, txt: quien.txt.slice(mas[0].length) };
    const conocido = quien && ctx.clientes.find((x) => x.plano === llano(quien.txt)); if (conocido) quien = { ...quien, txt: conocido.nombre };
  }
  // «boda, Camila y Jorge, 13 de marzo, Villa Toscana»: sin «en», el siguiente trozo es el lugar
  if (!lugar && quien) { const l = ts.find((x) => x.ini >= quien.fin && !x.intro && x.fin - x.ini > 3); if (l) lugar = l; }
  const campos = { cliente: quien?.txt || "", tipo: tipo?.key || "", nota: tipo?.nota ? tipo.nota : "", fecha: exacta?.fecha || "", hora: horas[0]?.hora || "", lugar: lugar?.txt || "", total: t, anticipo: a, invitados: invitados[0]?.n || null, telefono: fono[0]?.txt || "" };
  if (campos.nota) campos.nota = texto.slice(tipo.ini, tipo.fin);
  return [{ intencion: "reserva", campos, mes: !exacta && mes ? mes.mes : null, mala: mala ? texto.slice(mala.ini, mala.fin) : "" },
    [...(quien ? [{ ini: quien.ini, fin: quien.fin, clase: "pe" }] : []), ...(lugar ? [{ ini: lugar.ini, fin: lugar.fin, clase: "lu" }] : []), ...marcas, ...(tipo ? [{ ini: tipo.ini, fin: tipo.fin, clase: "ti" }] : [])]];
}

/** Para los campos de la reserva: «el viernes» o «15/02» -> fecha; «4 y media» -> hora. "" si no se entiende. */
export const leerFecha = (texto, hoy, en = false) => fechasEn(` ${/^\s*\d{1,2}\s*$/.test(texto) ? `el ${texto}` : llano(texto)} `, hoy, { en }).find((f) => f.fecha)?.fecha || "";
export const leerHora = (texto) => { const p = llano(texto).trim(); return (horasEn(p)[0] || horasEn(`a las ${p}`)[0])?.hora || ""; };
