// Un número que cuenta hasta su nuevo valor cuando cambia: al cobrar, lo que deben baja a la vista.
// Al abrir la página no se mueve: ahí hay que leerlo de una vez.
import { useLayoutEffect, useRef } from "react";

const quieto = () => document.hidden || document.documentElement.dataset.animations === "false" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function Numero({ value, format = String, ms = 550 }) {
  const ref = useRef(null), visto = useRef(value);
  useLayoutEffect(() => {
    const el = ref.current, de = visto.current, pon = (v) => { visto.current = v; el.textContent = format(v); };
    if (de === value) return undefined;
    if (quieto()) { pon(value); return undefined; }
    const t0 = performance.now(); let id = 0;
    const paso = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); pon(k < 1 ? Math.round(de + (value - de) * (1 - (1 - k) ** 3)) : value); if (k < 1) id = requestAnimationFrame(paso); };
    paso(t0);
    const seguro = setTimeout(() => pon(value), ms + 250);          // con la ventana oculta no hay cuadros
    return () => { cancelAnimationFrame(id); clearTimeout(seguro); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <span ref={ref} className="tabular-nums">{format(value)}</span>;
}
