// Péndulo con resorte: una sola animación mece todas las tiras colgadas y se apaga cuando la última se queda quieta.
const vivas = new Map(); let raf = 0, antes = 0;
function paso(ahora) {
  const dt = Math.min(.03, Math.max(0, ahora - antes) / 1000); antes = ahora;
  for (const [el, p] of vivas) {
    if (p.espera > 0) { p.espera -= dt; continue; }
    p.v += p.golpe - (62 * p.a + 2.7 * p.v) * dt; p.golpe = 0; p.a += p.v * dt;
    if (el.isConnected && (Math.abs(p.a) > .05 || Math.abs(p.v) > .7)) el.style.rotate = `${p.a.toFixed(3)}deg`; else { el.style.rotate = ""; vivas.delete(el); }
  }
  raf = vivas.size ? requestAnimationFrame(paso) : 0;
}
/** golpe: grados por segundo (60 la abre unos 7°). espera: segundos antes de empezar. */
export function mece(el, golpe, espera = 0) {
  if (!el) return;
  const p = vivas.get(el) || { a: 0, v: 0, golpe: 0, espera }; p.golpe = Math.max(-190, Math.min(190, p.golpe + golpe)); vivas.set(el, p);
  if (!raf) { antes = performance.now(); raf = requestAnimationFrame(paso); }
}
