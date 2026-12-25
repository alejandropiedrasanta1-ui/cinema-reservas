// El marco de cada motion graphic: lienzo de 640×200, empieza cuando se ve y se repite al pulsarlo.
// Es un adorno que explica (aria-hidden): todo lo que dice está también en los controles de la opción.
import "./escenas.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

const quieto = () => document.hidden || document.documentElement.dataset.animations === "false" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Un grupo que se desliza a su nuevo sitio cuando cambian x, y, giro o escala. */
export const En = ({ x = 0, y = 0, giro = 0, escala = 1, className = "", style, children, ...p }) => (
  <g className={`e-en ${className}`} style={{ transform: `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})`, ...style }} {...p}>{children}</g>
);
/** Una entrada: <A c="cae" r={.2}> */
export const A = ({ c, r = 0, children, style, ...p }) => <g className={`a-${c}`} style={{ "--r": `${r}s`, ...style }} {...p}>{children}</g>;
export const Trazo = ({ d, r = 0, dur, c = "", ...p }) => <path d={d} pathLength="1" className={`li a-traza ${c}`} style={{ "--r": `${r}s`, ...(dur ? { "--d": `${dur}s` } : null) }} {...p} />;
/** Un número que cuenta hasta su valor, dentro del dibujo. */
export function Cuenta({ v, f = String, ms = 600, ...p }) {
  const ref = useRef(null), visto = useRef(v), fmt = useRef(f); fmt.current = f;
  useLayoutEffect(() => {
    const de = visto.current, pon = (x) => { visto.current = x; if (ref.current) ref.current.textContent = fmt.current(x); };
    if (de === v || quieto()) { pon(v); return undefined; }
    let id = 0; const t0 = performance.now(); pon(de);
    const paso = (t) => { const k = Math.min(1, (t - t0) / ms); pon(k < 1 ? de + (v - de) * (1 - (1 - k) ** 3) : v); if (k < 1) id = requestAnimationFrame(paso); };
    id = requestAnimationFrame(paso); const fin = setTimeout(() => pon(v), ms + 250);
    return () => { cancelAnimationFrame(id); clearTimeout(fin); };
  }, [v, ms]);
  return <text ref={ref} {...p}>{f(v)}</text>;
}

export default function Escena({ nombre, baja = false, trabaja = false, children, className = "" }) {
  const ref = useRef(null), [ve, setVe] = useState(false), [n, setN] = useState(0);
  useEffect(() => {
    if (ve) return undefined;
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVe(true); o.disconnect(); } }, { threshold: 0.35 });
    o.observe(ref.current); return () => o.disconnect();
  }, [ve]);
  return (
    <div ref={ref} aria-hidden="true" data-testid={`escena-${nombre}`} data-ve={ve || undefined} onClick={() => setN((x) => x + 1)}
      className={`escena ${baja ? "escena-baja" : ""} ${trabaja ? "e-trabaja" : ""} ${className}`}>
      <svg className="e-lienzo" viewBox="0 0 640 200" preserveAspectRatio="xMidYMid meet" key={n}>{children}</svg>
    </div>
  );
}
