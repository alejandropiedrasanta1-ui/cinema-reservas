// Cómo se dicen las cosas: fechas, horas, tipos y listas en palabras, en español y en inglés.
import { DIAS, DIAS_EN, MESES, MESES_EN, diaSemana } from "../useEstudio";
import { getEventTypeName } from "@/lib/eventConfig";
import { leerFecha, llano, suma } from "./entender";

const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const nombreDia = (f, es) => (es ? DIAS : DIAS_EN)[diaSemana(f)];
export const mesDe = (m, es) => (es ? MESES[m].toLowerCase() : MESES_EN[m]);
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
/** «marzo», o «marzo de 2028» si no es de este año (ni uno de los seis meses que siguen). */
export const mesAnio = ({ year, month }, hoy, es) => { const n = (year - +hoy.slice(0, 4)) * 12 + month - +hoy.slice(5, 7) + 1; return `${mesDe(month, es)}${year === +hoy.slice(0, 4) || (n > 0 && n <= 6) ? "" : es ? ` de ${year}` : ` ${year}`}`; };
/** «13 de marzo»; con el año si no es el próximo 13 de marzo. */
export function diaMes(f, hoy, es) {
  const s = es ? `${+f.slice(8, 10)} de ${mesDe(+f.slice(5, 7) - 1, true)}` : `${mesDe(+f.slice(5, 7) - 1, false)} ${+f.slice(8, 10)}`;
  return leerFecha(s, hoy, !es) === f || (f < hoy && dias(f, hoy) < 200) ? s : `${s}${es ? " de" : ","} ${f.slice(0, 4)}`;
}
/** «Sábado 13 de marzo» (se puede volver a leer con leerFecha: por eso lo pasado siempre lleva el año). */
export function fechaLarga(f, hoy, es) {
  const d = nombreDia(f, es), s = diaMes(f, hoy, es), con = es ? `${d} ${s}` : `${d}, ${s}`;
  return mayus(f < hoy && !s.includes(f.slice(0, 4)) ? `${con}${es ? " de" : ","} ${f.slice(0, 4)}` : con);
}
/** Cuándo es, partido para resaltar solo el dato: {antes: "este ", dato: "sábado"}. En una lista, «el sábado». */
export function cuando(f, hoy, es, enLista) {
  const n = dias(hoy, f), d = nombreDia(f, es);
  if (n === 0) return { antes: "", dato: es ? "hoy" : "today" };
  if (n === 1) return { antes: "", dato: es ? "mañana" : "tomorrow" };
  if (n === -1) return { antes: "", dato: es ? "ayer" : "yesterday" };
  if (n > 1 && n < 7) return { antes: es ? (enLista ? "el " : "este ") : enLista ? "on " : "this ", dato: d };
  return { antes: es ? "el " : "on ", dato: es ? `${d} ${diaMes(f, hoy, es)}` : `${d}, ${diaMes(f, hoy, es)}` };
}
export const frase = ({ antes, dato }) => antes + dato;
export const alzar = (c) => (c.antes ? { ...c, antes: mayus(c.antes) } : { ...c, dato: mayus(c.dato) });
/** «sáb 26 dic» para las listas; «2 sep 2025» si queda lejos. */
export const fechaCorta = (f, es, hoy) => { const s = `${+f.slice(8, 10)} ${mesDe(+f.slice(5, 7) - 1, es).slice(0, 3)}`, n = dias(hoy, f); return n < -180 || n > 330 ? `${s} ${f.slice(0, 4)}` : `${nombreDia(f, es).slice(0, 3)} ${s}`; };

export function decirHora(h, es) {
  const m = /^(\d{1,2}):(\d{2})/.exec(h || ""); if (!m) return h || "";
  const n = +m[1] % 24; return `${n % 12 || 12}:${m[2]}\u00a0${es ? (n < 12 ? "a.\u00a0m." : "p.\u00a0m.") : n < 12 ? "am" : "pm"}`;
}
export const aLas = (h, es) => { const s = decirHora(h, es); return !/^\d/.test(s) ? s : es ? `${/^1:/.test(s) ? "a la" : "a las"} ${s}` : `at ${s}`; };

// Los tipos de fábrica tienen su nombre dicho; en los tuyos el artículo se saca de cómo termina la palabra
const DICHO = { "Boda": ["la", "boda", "wedding"], "Quinceañera": ["los", "XV años", "quinceañera"], "Fiesta Social": ["la", "fiesta", "party"], "Evento Corporativo": ["el", "evento corporativo", "corporate event"], "Conferencia": ["la", "conferencia", "conference"], "Otro": ["el", "evento", "event"], "": ["el", "evento", "event"] };
const SIGLA = /^(?=.*[A-ZÁÉÍÓÚÑ])[A-ZÁÉÍÓÚÑ\d&.]{2,}$/;
/** «la boda», «el bautizo», «los XV años»: [artículo, nombre] */
export function elTipo(tipo, es) {
  const nombre = getEventTypeName(tipo) || "", d = nombre === tipo ? DICHO[tipo] : null;
  if (d) return es ? [d[0], d[1]] : ["the", d[2]];
  const n = nombre.split(" ").map((w) => (SIGLA.test(w) ? w : w.toLowerCase())).join(" ") || (es ? "evento" : "event");
  if (!es) return ["the", n];
  const w = llano(n.split(" ")[0]), fem = /(?:a|cion|sion|dad)s?$|(?:cion|sion)es$/.test(w), pl = /s$/.test(w) && w.length > 3;
  return [fem ? (pl ? "las" : "la") : pl ? "los" : "el", n];
}
/** «la boda de », «the wedding of » */
export const elEventoDe = (tipo, es) => `${elTipo(tipo, es).join(" ")} ${es ? "de" : "of"} `;
/** Lo que va entre el penúltimo y el último de una lista: «Marcela e Iván». */
export const nexo = (sig, es) => (es ? (/^h?i(?![aeou])/.test(llano(sig || "")) ? " e " : " y ") : " and ");
export const junta = (l, es) => l.map((x, i) => (i === 0 ? x : (i === l.length - 1 ? nexo(x, es) : ", ") + x)).join("");
const NUMEROS = ["cero", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez"], NUMEROS_EN = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const enLetras = (n, es) => (es ? NUMEROS : NUMEROS_EN)[n] || String(n);

/** Nombre de pila de cada uno; si dos se llaman igual, el nombre entero. */
export function nombresDePila(equipo) {
  const pila = (s) => s.nombre.trim().split(/\s+/)[0], veces = {};
  for (const s of equipo) veces[pila(s)] = (veces[pila(s)] || 0) + 1;
  return new Map(equipo.map((s) => [s.id, veces[pila(s)] > 1 ? s.nombre : pila(s)]));
}

/** Frases de ejemplo hechas con tus datos. «hace»: si es una pregunta se contesta; si no, se escribe para que la revises. */
export function ejemplos({ todos, proximo, hoy, es, debeEquipo, tipos }) {
  const deudor = proximo?.falta > 0 ? proximo : todos.find((e) => e.fecha >= hoy && e.falta > 0) || todos.find((e) => e.falta > 0);
  const lista = [];
  if (deudor) {
    const corto = deudor.cliente.split(es ? / (?:y|e) / : / (?:y|e|and) /)[0], unico = corto.length > 2 && corto.length <= 26 && todos.filter((e) => llano(e.cliente).includes(llano(corto))).every((e) => e.cliente === deudor.cliente);
    const quien = unico ? corto : deudor.cliente, monto = deudor.falta >= 3000 ? (es ? "3 mil" : "3k") : deudor.falta >= 1000 ? (es ? "mil" : "1k") : String(deudor.falta);
    if (quien.length <= 40) lista.push({ que: "pago", txt: es ? `${quien} me pagó ${monto}` : `${quien} paid me ${monto}` });
  }
  const n = proximo ? dias(hoy, proximo.fecha) : 99;
  const cual = n < 2 ? (es ? (n ? "mañana" : "hoy") : n ? "tomorrow" : "today") : n < 7 ? `${es ? "el " : "on "}${nombreDia(proximo.fecha, es)}` : proximo ? `${es ? "en " : "in "}${mesDe(+proximo.fecha.slice(5, 7) - 1, es)}` : es ? "el sábado" : "on Saturday";
  lista.push({ que: "agenda", hace: true, txt: es ? `¿Qué tengo ${cual}?` : `What do I have ${cual}?` });
  if (todos.some((e) => e.falta > 0)) lista.push({ que: "deben", hace: true, txt: es ? "¿Quién me debe?" : "Who owes me?" });
  if (debeEquipo > 0) lista.push({ que: "debo", hace: true, txt: es ? "¿A quién le debo?" : "Who do I owe?" });
  const lugar = todos.find((e) => e.lugar && e.lugar.length <= 26)?.lugar || "Villa Toscana", m = (+suma(hoy, 80).slice(5, 7) - 1);
  const tipo = (tipos?.find((x) => x.key === "Boda") || tipos?.[0])?.nombre || (es ? "Boda" : "Wedding");
  lista.push({ que: "reserva", txt: es ? `${tipo} de Camila y Jorge el 13 de ${mesDe(m, true)} en ${lugar}, 14 mil` : `${tipo === "Boda" ? "Wedding" : tipo} for Camila and Jorge on ${mesDe(m, false)} 13 at ${lugar}, 14k` });
  return lista;
}
