// Cambio de claro a oscuro: los colores nuevos se abren en círculo desde donde se pulsó.
// Con las animaciones apagadas, o en un navegador sin View Transitions, el cambio es inmediato.
import { flushSync } from "react-dom";

let x = 0, y = 0, turno = 0;
window.addEventListener("pointerdown", (e) => { x = e.clientX; y = e.clientY; }, { capture: true, passive: true });

export function telon(cambia) {
  const raiz = document.documentElement;
  const quieto = raiz.dataset.animations === "false" || document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (quieto || !document.startViewTransition) { cambia(); return; }
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  raiz.style.setProperty("--telon-x", `${x}px`); raiz.style.setProperty("--telon-y", `${y}px`); raiz.style.setProperty("--telon-r", `${Math.ceil(r)}px`);
  raiz.dataset.telon = "1";
  const mio = ++turno, fin = () => { if (mio === turno) delete raiz.dataset.telon; };      // si se pulsó otra vez, lo quita el último
  try { document.startViewTransition(() => flushSync(cambia)).finished.then(fin, fin); } catch { cambia(); fin(); }
}
