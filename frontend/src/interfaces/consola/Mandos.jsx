// Los mandos de la consola: perilla con anillo de leds, vúmetro de aguja, medidor, fader que se arrastra y cables.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Numero from "@/components/motion/Numero";

const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Redondeo cómodo para mover dinero con la mano. */
export const pasoDe = (total) => (total >= 200000 ? 1000 : total >= 4000 ? 100 : total >= 500 ? 25 : 1);

export function Perilla({ v = 0, n = 13, tam = 62, naranja, vuelta }) {
  const p = entre(v), hasta = p > 0 ? Math.max(1, Math.round(p * n)) : 0;
  return <span className="co-per" data-naranja={naranja || undefined} data-vuelta={vuelta || undefined} style={{ "--t": `${tam}px`, "--v": p }} aria-hidden="true">
    <svg viewBox="-50 -50 100 100">{Array.from({ length: n }, (_, i) => { const a = ((-135 + (270 * i) / (n - 1)) * Math.PI) / 180; return <circle key={i} cx={Math.sin(a) * 45} cy={-Math.cos(a) * 45} r={n > 20 ? 2.4 : 3.2} className={i < hasta ? "on" : ""} style={{ "--i": i }} />; })}</svg>
    <b /><i />
  </span>;
}

/** Aguja con muelle: sigue al valor, se pasa un poco y vuelve; al cobrar da un salto. */
export function Vumetro({ v = 0, quieto, alto = "ok", children }) {
  const aguja = useRef(null), m = useRef({ x: 0, v: 0 });
  useEffect(() => {
    const s = m.current, fin = entre(v), pinta = () => { if (aguja.current) aguja.current.style.transform = `rotate(${-48 + entre(s.x, -0.03, 1.05) * 96}deg)`; };
    if (quieto || document.hidden) { s.x = fin; s.v = 0; pinta(); return undefined; }
    let id = 0, antes = performance.now();
    const paso = (t) => { const dt = Math.min(0.03, (t - antes) / 1000); antes = t; s.v += ((fin - s.x) * 130 - s.v * 9) * dt; s.x += s.v * dt; pinta(); if (Math.abs(fin - s.x) > 0.001 || Math.abs(s.v) > 0.006) id = requestAnimationFrame(paso); };
    id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id);
  }, [v, quieto]);
  const en = (g, r) => { const a = ((-48 + g * 96) * Math.PI) / 180; return `${(100 + Math.sin(a) * r).toFixed(1)} ${(126 - Math.cos(a) * r).toFixed(1)}`; };
  return <div className="co-vu" data-alto={alto}>
    <svg viewBox="16 14 168 86" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path d={`M${en(0, 88)}A88 88 0 0 1 ${en(0.8, 88)}`} className="co-vu-arco" /><path d={`M${en(0.8, 88)}A88 88 0 0 1 ${en(1, 88)}`} className="co-vu-fin" />
      {Array.from({ length: 21 }, (_, i) => <path key={i} d={`M${en(i / 20, 88)}L${en(i / 20, i % 5 ? 94 : 101)}`} className="co-vu-raya" />)}
      <g ref={aguja} className="co-vu-aguja"><path d="M100 126V30" /></g><circle cx="100" cy="104" r="15" className="co-vu-eje" />
    </svg><p>{children}</p>
  </div>;
}

export const Medidor = ({ v = 0, echado, className = "" }) => <span className={`co-leds ${echado ? "co-echado" : ""} ${className}`} style={{ "--v": entre(v) }} aria-hidden="true"><i /></span>;

/** Arrastre vertical de una tapa ([data-tapa]) dentro de su vía. alMover(p) y alSoltar(p | null) con p de 0 (abajo) a 1 (arriba). */
export function useArrastre({ fijo, media, soloTapa, alMover, alSoltar }) {
  const via = useRef(null), agarre = useRef(null);
  const parte = (ev) => { const r = via.current.getBoundingClientRect(); return entre(1 - (ev.clientY - agarre.current - r.top - media) / (r.height - 2 * media)); };
  return {
    ref: via, onDragStart: (ev) => ev.preventDefault(),
    onPointerDown: (ev) => { const tapa = ev.target.closest("[data-tapa]"); if (fijo || ev.button || (soloTapa && !tapa)) return; const c = tapa?.getBoundingClientRect(); agarre.current = c ? ev.clientY - (c.top + c.height / 2) : 0; via.current.setPointerCapture(ev.pointerId); if (!tapa) alMover(parte(ev)); },
    onPointerMove: (ev) => { if (agarre.current !== null) alMover(parte(ev)); },
    onPointerUp: (ev) => { if (agarre.current === null) return; const p = parte(ev); agarre.current = null; alSoltar(p); },
    onPointerCancel: () => { if (agarre.current === null) return; agarre.current = null; alSoltar(null); },
  };
}
const TECLAS = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10, Home: -1e9, End: 1e9 };

/** Fader de cobro: subirlo propone un monto (no cobra). Nunca baja de lo ya pagado. */
export function Fader({ e, propuesta = 0, tocar, proponer, estudio }) {
  const { t, dinero } = estudio, [lleva, setLleva] = useState(null), fijo = e.falta <= 0, paso = pasoDe(e.total), monto = lleva ?? propuesta;
  const redondea = (x) => entre(x >= e.falta - paso / 2 ? e.falta : Math.round(x / paso) * paso, 0, e.falta);
  const de = (p) => redondea(p * e.total - e.pagado);
  const a = useArrastre({ fijo, media: 31, alMover: (p) => { tocar(); setLleva(de(p)); }, alSoltar: (p) => { setLleva(null); if (p !== null) proponer(de(p)); } });
  const tecla = (ev) => { const d = TECLAS[ev.key]; if (!d || fijo) return; ev.preventDefault(); tocar(); proponer(redondea(entre(monto + d * paso, 0, e.falta))); };
  return <div className="co-fader" {...a} onKeyDown={tecla} data-mueve={lleva !== null || undefined} role="slider" tabIndex={fijo ? -1 : 0} aria-orientation="vertical" aria-disabled={fijo || undefined} aria-label={t(`Cobrar a ${e.cliente}`, `Charge ${e.cliente}`)} aria-valuemin={e.pagado} aria-valuemax={e.total} aria-valuenow={e.pagado + monto} aria-valuetext={monto ? t(`${dinero(monto)} más`, `${dinero(monto)} more`) : t(`${dinero(e.pagado)} de ${dinero(e.total)}`, `${dinero(e.pagado)} of ${dinero(e.total)}`)} style={{ "--v": e.total > 0 ? Math.min(1, (e.pagado + monto) / e.total) : 1 }} data-testid={`fader-${e.id}`}>
    <span className="co-escala" aria-hidden="true"><b>100</b><b>50</b><b>0</b></span><span className="co-ranura" /><Medidor v={e.parte} />
    <span className="co-tapa" data-tapa="">{monto > 0 && <em>+{dinero(monto)}</em>}</span>
  </div>;
}

/** Cables que cuelgan de cada [data-sale=k] a su [data-llega=k] dentro de la caja que lo contiene. lista = [{ k, listo }]. */
export function Cables({ lista }) {
  const dibujo = useRef(null), [vias, setVias] = useState([]), clave = lista.map((x) => x.k).join();
  useLayoutEffect(() => {
    const c = dibujo.current.parentElement;
    // con offset y no con getBoundingClientRect: el módulo puede estar girando al entrar
    const mide = () => { const centro = (e) => { let x = e.offsetWidth / 2, y = e.offsetHeight / 2; for (let n = e; n && n !== c; n = n.offsetParent) { x += n.offsetLeft; y += n.offsetTop; } return [x, y]; };
      setVias(clave.split(",").filter(Boolean).flatMap((k) => { const a = c.querySelector(`[data-sale="${k}"]`), b = c.querySelector(`[data-llega="${k}"]`); if (!a || !b) return []; const [x1, y1] = centro(a), [x2, y2] = centro(b), cae = 34 + Math.abs(y2 - y1) * 0.22; return [{ k, d: `M${x1} ${y1}C${x1 + 6} ${Math.max(y1, y2) + cae},${x2 - 46} ${y2 + cae},${x2} ${y2}` }]; })); };
    mide(); const o = new ResizeObserver(mide); o.observe(c); return () => o.disconnect();
  }, [clave]);
  return <svg className="co-cables" aria-hidden="true" ref={dibujo}>{vias.map((v, i) => { const listo = lista.find((x) => x.k === v.k)?.listo; return <g key={v.k} data-listo={listo || undefined} style={{ "--i": i }}><path d={v.d} className="co-c1" pathLength="1" /><path d={v.d} className="co-c2" pathLength="1" /><path d={v.d} className="co-c3" pathLength="1" />{listo && <path d={v.d} className="co-pulso" pathLength="1" />}</g>; })}</svg>;
}
/** Una cifra que se encoge para caber en su pantalla. */
export const Cifron = ({ valor, formato }) => <strong style={{ "--n": Math.max(7, formato(valor).length) }}><Numero value={valor} format={formato} /></strong>;
export const Tornillos = () => <span className="co-tornillos" aria-hidden="true"><i /><i /><i /><i /></span>;
/** Lo que acaba de entrar en un evento: { suma, lleno } durante segundo y medio, y luego null. */
export function useGolpe(e, quieto) {
  const [g, setG] = useState(null), antes = useRef(null), id = e?.id, pagado = e?.pagado, lleno = e?.falta <= 0;
  useEffect(() => {
    const a = antes.current; antes.current = { id, pagado };
    if (quieto || !a || a.id !== id || !(pagado > a.pagado)) { setG(null); return undefined; }
    setG({ suma: pagado - a.pagado, lleno }); const x = setTimeout(() => setG(null), 1500); return () => clearTimeout(x);
  }, [id, pagado, lleno, quieto]);
  return g;
}
