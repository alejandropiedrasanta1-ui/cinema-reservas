// Las piezas con que se arman las frases: el resaltador, el dinero que cuenta y las filas de las listas.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, useReducedMotionConfig } from "framer-motion";
import { useCharla } from "./charla";
import { elTipo, decirHora, fechaCorta } from "./decir";

/** Texto resaltado. Con onClick es un botón: todo lo resaltado que se puede tocar, se toca.
 *  c: fe fecha, pe persona, lu lugar, de lo que falta, di lo pagado, ti lo demás. n: turno al pintarse.
 *  punto: si cierra la frase, el punto va dentro cuando el dato ocupa varios renglones (fuera quedaría solo abajo). */
export function Luz({ c, n = 0, onClick, title, disabled, punto, children: dato, ...mas }) {
  const largo = typeof dato === "string" && dato.length > 27, estilo = { "--n": Math.min(n, 12) }, cierre = punto && !String(dato).endsWith(".") ? "." : "";
  const children = largo ? dato + cierre : dato;
  const luz = onClick
    ? <button type="button" className="frase-luz" data-c={c} data-largo={largo || undefined} style={estilo} onClick={onClick} title={title} disabled={disabled} {...mas}>{children}</button>
    : <mark className="frase-luz" data-c={c} data-largo={largo || undefined} style={estilo} title={title} {...mas}>{children}</mark>;
  return cierre && !largo ? <>{luz}{cierre}</> : luz;
}
/** Un nombre o dato dentro de una frase que también lleva a algún lado, sin robarse la atención. No es un
 *  <button> porque esos no se parten en renglones y un nombre largo dejaría un hueco en medio de la frase. */
export const Liga = ({ children, onClick, ...mas }) => <span role="button" tabIndex={0} className="frase-liga" onClick={onClick} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }} {...mas}>{children}</span>;

/** Cantidad que va contando de lo que era a lo que es. */
export function Cuenta({ v }) {
  const { dinero, redondo } = useCharla().estudio, quieto = useReducedMotionConfig();
  const ref = useRef(null), va = useRef(v);
  useLayoutEffect(() => {
    const el = ref.current, de = va.current;
    if (de === v) return;
    if (quieto || document.hidden) { va.current = v; return; }
    const pon = (x) => { va.current = x; el.textContent = x === v ? dinero(v) : redondo(x); };
    pon(de + (v > de ? 0.001 : -0.001));
    const a = animate(de, v, { duration: 0.95, ease: [0.3, 0, 0.1, 1], onUpdate: pon, onComplete: () => pon(v) });
    return () => a.stop();
  }, [v, quieto, dinero, redondo]);
  return <span ref={ref}>{dinero(v)}</span>;
}
/** Cantidad resaltada; al bajar lo que se debe se pone verde un momento. */
export function Dinero({ v, c, ...mas }) {
  const [antes, setAntes] = useState(v), [cobra, setCobra] = useState(false);
  if (antes !== v) { setAntes(v); setCobra(c === "de" && v < antes); }
  useEffect(() => { if (!cobra) return; const id = setTimeout(() => setCobra(false), 1200); return () => clearTimeout(id); }, [cobra, v]);
  return <Luz c={c} data-cobra={cobra || undefined} {...mas}><Cuenta v={v} /></Luz>;
}

/** Cómo va el pago de un evento, en una sola marca. */
export function Estado({ e, n }) {
  const { estudio: { t, dinero }, hace } = useCharla();
  if (e.falta > 0) return <Dinero key={e.id} v={e.falta} c="de" n={n} onClick={() => hace.cobrar(e.id)} title={t("Anotar un pago", "Record a payment")} aria-label={t(`Faltan ${dinero(e.falta)}. Anotar un pago de ${e.cliente}`, `${dinero(e.falta)} left. Record a payment from ${e.cliente}`)} />;
  return e.total > 0 ? <Luz c="di" n={n}>{t("Pagado", "Paid")}</Luz> : <Luz c="ti" n={n}>{t("Sin precio", "No price")}</Luz>;
}

export function FilaEvento({ e, n = 0, conFecha = true, alElegir, children }) {
  const { estudio: { es, t, hoy }, hace } = useCharla();
  const [, tipo] = elTipo(e.tipo, es);
  return (
    <li className="frase-fila">
      <span className="frase-fila-cuando">{conFecha ? fechaCorta(e.fecha, es, hoy) : decirHora(e.hora, es) || t("Sin hora", "No time")}</span>
      <button type="button" className="frase-fila-quien" title={[e.cliente, tipo, e.lugar].filter(Boolean).join(", ")} onClick={() => (alElegir ? alElegir(e) : hace.evento(e.id))}><b>{e.cliente}</b><em>{e.lugar && !conFecha ? `${tipo}, ${e.lugar}` : tipo}</em></button>
      {children || <Estado e={e} n={n} />}
    </li>
  );
}
export const FilasEventos = ({ lista, ...mas }) => <ul className="frase-filas">{lista.map((e, i) => <FilaEvento key={e.id} e={e} n={i} {...mas} />)}</ul>;

/** Botón de una acción que tarda: no se puede pulsar dos veces. hace() devuelve una promesa. */
export function Boton({ hace, suave, children, ...mas }) {
  const [va, setVa] = useState(false), ocupado = useRef(false), vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const pulsa = async () => {
    if (ocupado.current) return;
    ocupado.current = true; const r = hace();
    if (r?.then) { setVa(true); try { await r; } finally { if (vivo.current) setVa(false); } }
    ocupado.current = false;
  };
  return <button type="button" className="frase-boton" data-suave={suave || undefined} disabled={va} onClick={pulsa} {...mas}>{children}</button>;
}
