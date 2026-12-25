// Piezas y textos que comparten los tres paneles del lente.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { diaSemana, diasDelMes, iso } from "../useEstudio";

const DIA = 86400000;
/** Los días del anillo son números corridos: así pasa de un mes a otro sin costura. */
export const numeroDe = (f) => { const y = +f.slice(0, 4), m = +f.slice(5, 7) - 1; return Date.UTC(y, m, Math.min(+f.slice(8, 10), diasDelMes(y, m))) / DIA; };
export const fechaDe = (n) => { const d = new Date(n * DIA); return iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };
/** Primera letra en mayúscula. */
export const frase = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** «sábado 26 de diciembre». Si es de otro año, lo dice. */
export function fechaLarga(f, { es, dias, meses, hoy }) {
  const d = +f.slice(8, 10), m = meses[+f.slice(5, 7) - 1], y = f.slice(0, 4) === hoy.slice(0, 4) ? "" : f.slice(0, 4);
  return es ? `${dias[diaSemana(f)]} ${d} de ${m.toLowerCase()}${y && ` de ${y}`}` : `${dias[diaSemana(f)]}, ${m} ${d}${y && `, ${y}`}`;
}
export const fechaCorta = (f, { es, dias, meses }) => (es ? `${dias[diaSemana(f)].slice(0, 3)} ${+f.slice(8, 10)} ${meses[+f.slice(5, 7) - 1].slice(0, 3).toLowerCase()}` : `${dias[diaSemana(f)].slice(0, 3)}, ${meses[+f.slice(5, 7) - 1].slice(0, 3)} ${+f.slice(8, 10)}`);
export function cuando(dias, t) {
  if (dias === 0) return t("es hoy", "it is today");
  if (dias === 1) return t("es mañana", "it is tomorrow");
  if (dias === -1) return t("fue ayer", "it was yesterday");
  return dias > 0 ? t(`faltan ${dias} días`, `${dias} days to go`) : t(`fue hace ${-dias} días`, `it was ${-dias} days ago`);
}
export const lista = (nombres, es) => new Intl.ListFormat(es ? "es" : "en").format(nombres);

/** Primer nombre; si dos personas lo comparten, con la inicial de lo que sigue. */
export function nombresCortos(gente) {
  const primero = (s) => s.nombre.split(/\s+/), n = {};
  for (const s of gente) n[primero(s)[0]] = (n[primero(s)[0]] || 0) + 1;
  return new Map(gente.map((s) => { const [a, b] = primero(s); return [s.id, n[a] > 1 && b ? `${a} ${b[0]}.` : a]; }));
}

/** Tamaño (en unidades del diseño) con el que un título cabe en 540 de ancho sin pasar de «alto». */
export function talla(texto, max = 88, alto = 190) {
  const ancho = (s) => [...s].reduce((x, c) => x + (/[A-ZÁÉÍÓÚÑMW@&]/.test(c) ? 0.56 : /[ilíj.,' ]/.test(c) ? 0.24 : 0.43), 0);
  const total = ancho(texto), palabra = Math.max(...texto.split(/\s+/).map(ancho));
  return [88, 76, 66, 56, 48, 42].find((s) => s <= max && palabra * s <= 540 && Math.ceil((total * s) / 510) * s <= alto) || 36;
}

const suave = (p) => (p < 0.5 ? 8 * p ** 4 : 1 - (-2 * p + 2) ** 4 / 2);
/** Cifra que cuenta hasta su nuevo valor cuando cambia lo mismo que ya mostraba (un pago, una meta). */
export function Cifra({ de, valor, formato, animar, className }) {
  const el = useRef(null), va = useRef({ de, valor }), escribe = useRef(formato);
  useLayoutEffect(() => { escribe.current = formato; });
  useLayoutEffect(() => {
    const v0 = va.current.valor, mismo = va.current.de === de, pon = (v) => { va.current = { de, valor: v }; el.current.textContent = escribe.current(v); };
    if (!animar || !mismo || v0 === valor) { pon(valor); return; }
    let raf, t0 = 0; pon(v0);
    const paso = (t) => { t0 = t0 || t; const p = Math.min(1, (t - t0) / 950); pon(p < 1 ? Math.round(v0 + (valor - v0) * suave(p)) : valor); if (p < 1) raf = requestAnimationFrame(paso); };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [de, valor, animar]);
  return <span ref={el} className={className}>{formato(valor)}</span>;
}

/** Cuadro pequeño que se abre desde un botón: se cierra al tocar fuera, con Escape o al elegir. */
export function useDesplegable() {
  const [abierto, setAbierto] = useState(false), caja = useRef(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (!caja.current?.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === "Escape") { e.stopPropagation(); setAbierto(false); caja.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", fuera); document.addEventListener("keydown", tecla, true);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla, true); };
  }, [abierto]);
  return [abierto, setAbierto, caja];
}
/** Flechas arriba y abajo entre los botones de una lista. */
export const flechas = (e) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
  const b = [...e.currentTarget.querySelectorAll("[data-fila]")], i = b.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault(); e.stopPropagation(); b[i + (e.key === "ArrowDown" ? 1 : -1)]?.focus();
};
