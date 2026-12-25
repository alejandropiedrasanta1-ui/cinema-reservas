import { useCallback, useEffect, useRef, useState } from "react";

export const menosMovimiento = () => document.documentElement.dataset.animations === "false" || matchMedia("(prefers-reduced-motion: reduce)").matches;

const LISTAS = { es: new Intl.ListFormat("es", { type: "conjunction" }), en: new Intl.ListFormat("en", { type: "conjunction" }) };
/** «Marcela, Iván y Rocío» («e Iván» cuando toca); con muchos, «… y 5 más». */
export function enLista(nombres, es, tope = 4) {
  const l = nombres.length > tope ? [...nombres.slice(0, tope - 1), es ? `${nombres.length - tope + 1} más` : `${nombres.length - tope + 1} more`] : nombres;
  return LISTAS[es ? "es" : "en"].format(l);
}

/** Cuánto falta para un evento, o cuánto hace que pasó. */
export function cuando({ dias }, t) {
  if (dias === 0) return t("hoy", "today");
  if (dias === 1) return t("mañana", "tomorrow");
  if (dias === -1) return t("ayer", "yesterday");
  const n = Math.abs(dias), [es, en] = n < 60 ? [`${n} días`, `${n} days`] : [`${Math.round(n / 30.4)} meses`, `${Math.round(n / 30.4)} months`];
  return dias > 0 ? t(`en ${es}`, `in ${en}`) : t(`hace ${es}`, `${en} ago`);
}

export const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** El título se achica si el nombre es largo o trae una palabra enorme (caben unos 11 caracteres por línea a tamaño completo). */
export function escalaTitulo(texto) {
  const palabra = Math.max(...texto.split(/\s+/).map((p) => p.length));
  return Math.max(0.44, Math.min(1, 10.6 / palabra, texto.length > 60 ? 0.5 : texto.length > 34 ? 0.62 : texto.length > 24 ? 0.8 : 1));
}

/** Acción que no se repite mientras está en marcha (doble clic, Enter dos veces). Devuelve [ocupado, hacer]. */
export function useUnaVez(accion) {
  const [ocupado, setOcupado] = useState(false), en = useRef(false), ultima = useRef(accion), vivo = useRef(true);
  useEffect(() => { ultima.current = accion; });
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const hacer = useCallback(async (...a) => {
    if (en.current) return undefined;
    en.current = true; setOcupado(true);
    try { return await ultima.current(...a); } finally { en.current = false; if (vivo.current) setOcupado(false); }
  }, []);
  return [ocupado, hacer];
}

/** Lo que está a la vista cambia en dos tiempos: lo de antes se hunde y luego entra lo nuevo. */
export function useRelevo(clave, valor) {
  const [puesta, setPuesta] = useState(clave), ultimo = useRef(valor), sale = puesta !== clave;
  useEffect(() => { if (!sale) ultimo.current = valor; }, [sale, valor]);
  useEffect(() => {
    if (!sale) return;
    const id = setTimeout(() => setPuesta(clave), menosMovimiento() ? 0 : 230);
    return () => clearTimeout(id);
  }, [sale, clave]);
  return [sale ? ultimo.current : valor, sale];
}
