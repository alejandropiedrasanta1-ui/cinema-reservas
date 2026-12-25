// Fechas como número de día (sin horas ni zonas horarias), colores de los clips y textos cortos
import { useEffect, useRef, useState } from "react";
import { leerMonto } from "../useEstudio";

const DIA = 86400000;
export const tope = (min, v, max) => Math.max(min, Math.min(max, v));
export const nDia = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10)) / DIA;
export const fechaDe = (n) => new Date(n * DIA).toISOString().slice(0, 10);
export const inicioMes = (y, m) => Date.UTC(y, m, 1) / DIA;
/** s: 0 = lunes */
export const partes = (n) => { const d = new Date(n * DIA); return { y: d.getUTCFullYear(), m: d.getUTCMonth(), d: d.getUTCDate(), s: (d.getUTCDay() + 6) % 7 }; };
export const mismoMes = (a, b) => { const x = partes(a), y = partes(b); return x.y === y.y && x.m === y.m; };

/** «sábado 26 de diciembre» (con año si no es el de hoy) */
export function fechaLarga(n, estudio, corta = false) {
  const { y, m, d, s } = partes(n), dia = estudio.dias[s], mes = estudio.meses[m], otro = y !== +estudio.hoy.slice(0, 4);
  if (corta) return estudio.t(`${dia} ${d}`, `${dia} ${d}`);
  return estudio.t(`${dia} ${d} de ${mes.toLowerCase()}${otro ? ` de ${y}` : ""}`, `${dia}, ${mes} ${d}${otro ? `, ${y}` : ""}`);
}
export const cuando = (dias, t) => (dias === 0 ? t("hoy", "today") : dias === 1 ? t("mañana", "tomorrow") : dias === 2 ? t("pasado mañana", "in 2 days") : t(`en ${dias} días`, `in ${dias} days`));
/** El tipo «Otro» se lee mejor como «Evento» */
export const tipoDe = (e, t) => (e.tipoNombre === "Otro" ? t("Evento", "Event") : e.tipoNombre);
export const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ── color de los clips: el del tipo de evento con el mismo matiz, aclarado para que el texto negro
// se lea siempre (el usuario puede haber elegido uno casi negro). Se calcula en OKLCH y se guarda.
const aLineal = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const aGama = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const tonos = new Map();
export function tono(color) {
  if (tonos.has(color)) return tonos.get(color);
  const hex = /^#[0-9a-f]{6}/i.test(color || "") ? color : "#64748b";
  const [r, g, b] = [1, 3, 5].map((i) => aLineal(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = tope(0.74, 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 0.92), a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, c = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  let rgb;
  for (let k = Math.min(1, 0.155 / (Math.hypot(a, c) || 1)); k > 0; k -= 0.02) {          // baja la intensidad hasta que quepa en la pantalla
    const A = a * k, C = c * k, x = (L + 0.3963377774 * A + 0.2158037573 * C) ** 3, y = (L - 0.1055613458 * A - 0.0638541728 * C) ** 3, z = (L - 0.0894841775 * A - 1.291485548 * C) ** 3;
    rgb = [4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z];
    if (rgb.every((v) => v >= -0.001 && v <= 1.001)) break;
  }
  const v = `#${rgb.map((x) => Math.round(aGama(tope(0, x, 1)) * 255).toString(16).padStart(2, "0")).join("")}`;
  tonos.set(color, v);
  return v;
}

/** Marcela Quiñónez -> «Marcela»; si hay dos Marcelas, nombre y apellido. */
export function nombresCortos(gente) {
  const veces = {}, primero = (s) => s.nombre.trim().split(/\s+/)[0] || s.nombre;
  for (const s of gente) veces[primero(s)] = (veces[primero(s)] || 0) + 1;
  return new Map(gente.map((s) => [s.id, veces[primero(s)] > 1 ? s.nombre : primero(s)]));
}

/** El monto escrito, o NaN si no es un pago válido (leerMonto se salta el signo: «-5» sería 5). */
export const montoValido = (s) => { const n = /[-−–]\s*(q|\$|€)?\s*[\d.,]/i.test(s) ? NaN : leerMonto(s); return n > 0 ? n : NaN; };

export const sinMovimiento = (estudio) => !estudio.animaciones || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Número que sube hasta su nuevo valor (un pago recién registrado). Al cambiar «clave» salta sin animar. */
export function useNumero(valor, clave, quieto) {
  const [v, setV] = useState(valor), ref = useRef({ clave, v: valor });
  useEffect(() => {
    const r = ref.current, de = r.v;
    if (r.clave !== clave || quieto || de === valor) { ref.current = { clave, v: valor }; setV(valor); return; }
    let id, t0;
    const paso = (ahora) => {
      t0 ??= ahora; const u = Math.min(1, (ahora - t0) / 700), x = u < 1 ? de + (valor - de) * (1 - (1 - u) ** 4) : valor;
      r.v = x; setV(x); if (u < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [valor, clave, quieto]);
  return ref.current.clave === clave ? v : valor;
}
