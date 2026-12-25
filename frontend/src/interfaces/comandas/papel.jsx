// Lo que comparten las pantallas de Comandas: la pinza, el código impreso, los renglones con puntos, la impresora y la cortina.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRecordado } from "../useEstudio";
import { Cobro } from "../base/piezas";
import { mece } from "./pendulo";

export const IMPRIME = "linear(0, .17 9%, .19 14%, .4 27%, .42 33%, .66 48%, .68 54%, .89 74%, .91 80%, 1)";      // a tirones, como sale el papel
export const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : t("Ya pasó", "Done"));
export const Pinza = () => <svg className="cm-pinza" viewBox="0 0 40 34" aria-hidden="true"><path d="M13 14V8a7 7 0 0 1 14 0v6" /><rect x="3" y="13" width="34" height="18" /><path d="M7 26h26" /></svg>;
/** Lo pagado, impreso como código de barras: lo que falta queda pálido. */
export const Codigo = ({ v }) => <span className="cm-codigo" aria-hidden="true"><i style={{ clipPath: `inset(0 ${(100 - v * 100).toFixed(2)}% 0 0)` }} /></span>;
export const R = ({ n, children, ...p }) => <p className="cm-r" {...p}><span>{n}</span><i aria-hidden="true" /><b>{children}</b></p>;

/** Un papel que cuelga de su pinza: llega meciéndose y se mueve con el ratón. */
export function Colgada({ quieto, i = 0, fuerza = 26, className = "", children, ...p }) {
  const ref = useRef(null);
  useEffect(() => { if (!quieto) mece(ref.current, (i % 2 ? -1 : 1) * fuerza, .12 + i * .05); }, [quieto, i, fuerza]);
  return <article ref={ref} className={`cm-colgada ${className}`} style={{ "--i": i }} onPointerEnter={(x) => !quieto && mece(ref.current, Math.sign(x.movementX || 1) * fuerza * .4)} {...p}><Pinza />{children}</article>;
}

/** Total, cada pago y lo que falta. Los cobros hechos hoy quedan como renglones nuevos. */
export function Cuenta({ e, estudio, children }) {
  const { t, dinero } = estudio, [c, setC] = useRecordado(`comanda-${e.id}`, { ultimo: e.pagado, pagos: [] }), d = Math.round((e.pagado - c.ultimo) * 100) / 100;
  if (d) setC({ ultimo: e.pagado, pagos: d > 0 ? [...c.pagos, { d, h: new Date().toTimeString().slice(0, 5) }] : c.pagos.slice(0, -1) });
  const hoy = c.pagos.reduce((s, p) => s + p.d, 0);
  return <div className="cm-cuenta"><R n={t("Total", "Total")}>{dinero(e.total)}</R><R n={t("Pagó", "Paid")}>{dinero(Math.max(0, e.pagado - hoy))}</R>
    {c.pagos.map((p, i) => <R key={i} n={`${t("Pagó", "Paid")} ${p.h}`} data-nuevo>{dinero(p.d)}</R>)}{children}
    <R n={t("Falta", "Left")} data-total style={{ "--c": dinero(e.falta).length }}>{dinero(e.falta)}</R><Codigo v={e.parte} /></div>;
}

function Hoja({ quieto, suelta, children }) {
  const ref = useRef(null), alto = useRef(0);
  // el papel siempre sube desde la ranura: entero al llegar, y solo el renglón nuevo al cobrar
  useLayoutEffect(() => { const h = ref.current.offsetHeight, d = h - alto.current, primera = !alto.current; alto.current = h; if (quieto || d < 2) return; ref.current.animate([{ transform: `translateY(${d}px)` }, { transform: suelta ? "translateY(-26px) rotate(-1.3deg)" : "none" }], { duration: primera ? 620 : 520, easing: IMPRIME }); });
  return <article ref={ref} className="cm-hoja" data-suelta={suelta || undefined}><div className="cm-papel">{children}</div></article>;
}
/** La impresora: el papel sale por arriba; abajo, el visor con el cobro y sus teclas. */
export function Impresora({ estudio, e, teclas, children }) {
  const { t, quieto } = estudio, maquina = useRef(null), pagado = e && e.falta <= 0;
  const tiembla = () => !quieto && maquina.current?.animate([{ translate: "0 0" }, { translate: "0 3px" }, { translate: "0 0" }], { duration: 90, iterations: 5 });
  return <div className="cm-impresora"><div className="cm-boca"><Hoja key={e?.id || "nada"} quieto={quieto} suelta={!!pagado}>{children}{pagado && e.total > 0 && <span className="cm-sello" aria-hidden="true">{t("Pagado", "Paid")}</span>}</Hoja></div>
    <div className="cm-maquina" ref={maquina}><span className="cm-ranura" aria-hidden="true" />{e && <div className="cm-visor">{pagado ? <output>{t("Pagado", "Paid")}</output> : <Cobro estudio={estudio} e={e} al={tiembla} />}</div>}<div className="cm-teclas">{teclas}</div></div></div>;
}

/** Cambio de pantalla: la cortina baja tapando la de antes, se corta y cae dejando ver la nueva. */
export function useCortina({ vista, id, pagina, quieto }) {
  const clave = `${vista}/${id}`, [m, setM] = useState({ clave, vista, id, pagina, fase: "" }), igual = m.clave === clave;
  if (igual && m.pagina !== pagina) setM({ ...m, pagina });
  useEffect(() => { if (igual) return undefined; const x = setTimeout(() => setM({ clave, vista, id, pagina: null, fase: "corta" }), quieto ? 0 : 170); return () => clearTimeout(x); }, [igual, clave, vista, id, quieto]);
  useEffect(() => { if (m.fase !== "corta") return undefined; const x = setTimeout(() => setM((a) => ({ ...a, fase: "" })), 260); return () => clearTimeout(x); }, [m.fase, m.clave]);
  return quieto ? { vista, id, pagina, fase: "" } : { ...m, fase: igual ? m.fase : "baja" };
}
