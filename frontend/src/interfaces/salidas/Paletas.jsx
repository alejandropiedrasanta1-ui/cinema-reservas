// Tablero de paletas: cada letra pasa por otras hasta caer en la suya. Un solo reloj mueve todas las filas.
import { useLayoutEffect, useRef } from "react";

const ABC = " ABCDEFGHIJKLMNÑOPQRSTUVWXYZ0123456789:.,/";
const pendientes = new Set(); let reloj = 0;
function gira() {
  for (const c of pendientes) {
    if (c.espera > 0) { c.espera--; continue; }
    if (c.pasos <= 0 || !c.el.isConnected) { c.el.textContent = c.fin; c.el.className = ""; pendientes.delete(c); continue; }
    c.pasos--; c.el.textContent = ABC[(Math.random() * ABC.length) | 0]; c.el.className = c.pasos & 1 ? "g" : "";
  }
  if (!pendientes.size) { clearInterval(reloj); reloj = 0; }
}
const corta = (t, n) => { const s = String(t ?? "").toUpperCase(); return (s.length > n ? s.slice(0, n - 1).trimEnd() + "." : s).padEnd(n, " "); };

/** n = cuántas paletas tiene la columna; fila = para que caigan de arriba abajo. */
export default function Paletas({ texto, n, fila = 0, quieto, className = "", derecha }) {
  const caja = useRef(null), antes = useRef(null), bruto = corta(texto, n), listo = derecha ? bruto.trimEnd().padStart(n, " ") : bruto;
  useLayoutEffect(() => {
    const cel = caja.current.children, previo = antes.current; antes.current = listo;
    if (previo === listo) return;
    for (let i = 0; i < n; i++) {
      for (const p of pendientes) if (p.el === cel[i]) pendientes.delete(p);
      if (quieto || document.hidden || fila > 13) { cel[i].textContent = listo[i]; cel[i].className = ""; continue; }
      if (previo && previo[i] === listo[i]) continue;
      if (!previo) cel[i].textContent = " ";
      pendientes.add({ el: cel[i], fin: listo[i], espera: fila + (i >> 2), pasos: listo[i] === " " ? 2 : 4 + (i % 4) });
    }
    if (pendientes.size && !reloj) reloj = setInterval(gira, 42);
  }, [listo, n, fila, quieto]);
  return <span className={`sa-pal ${className}`} aria-hidden="true" ref={caja}>{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>;
}
