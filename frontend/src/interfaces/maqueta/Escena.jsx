// El escenario 3D: pone la cámara, la gira al arrastrar y coloca los rótulos (que son texto normal, no 3D)
// encima de su torre. La cámara la mueve una transición CSS (la lleva la tarjeta gráfica); aquí solo hay
// cuadros de animación mientras se mueve, para que los rótulos la sigan. Quieta, no gasta nada.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LIMITES, cssCamara, encuadra, enPantalla, gira, unidad } from "./geo";

const VIAJE = "transform 1.15s cubic-bezier(.5, .02, .12, 1)", ASIENTA = "transform .9s cubic-bezier(.16, 1, .3, 1)", LLEGA = "transform 1.7s cubic-bezier(.16, 1, .3, 1)";
const QUIETO = { x: 0, z: 0 };
/** Dentro del límite se mueve libre; fuera, cada vez cuesta más. */
const goma = (v, [a, b]) => (v < a ? a - (a - v) * 0.25 : v > b ? b + (v - b) * 0.25 : v);
const dentro = (v, [a, b]) => Math.min(b, Math.max(a, v));

export default function Escena({ encuadre, tablero, clave, rotulos, onToque, onSobre, entra, etiqueta }) {
  const caja = useRef(null), mundo = useRef(null), textos = useRef(new Map());
  const [tam, setTam] = useState(null);
  useLayoutEffect(() => {
    const el = caja.current, mide = () => setTam((t) => (t && t.w === el.clientWidth && t.h === el.clientHeight ? t : { w: el.clientWidth, h: el.clientHeight }));
    mide();
    const ro = new ResizeObserver(mide); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const vista = useMemo(() => {
    if (!tam?.w) return null;
    const { w, h } = tam, u = unidad(w, h), lente = { p: 2300 * u, ox: w * 0.62, oy: h * 0.34 };
    // de cerca, la torre se queda en la parte derecha; de lejos, el tablero ocupa todo lo que deja el texto
    const zona = encuadre.cerca ? [Math.max(w * 0.48, 600 * u), 190 * u, w * 0.95, h * 0.9] : [545 * u, 176 * u, w - 20 * u, h - 14 * u];
    return { u, w, lente, cam: encuadra({ ...encuadre, tope: encuadre.tope * u }, zona, lente) };
  }, [tam, encuadre]);

  // ── rótulos ──
  const pon = useCallback(() => {
    if (!vista || !mundo.current) return;
    const m = new DOMMatrix(getComputedStyle(mundo.current).transform), puestos = [];
    for (const r of rotulos) {
      const el = textos.current.get(r.id); if (!el) continue;
      // sobre la esquina más alta de la tapa ya proyectada
      const [px, py, pz, lado] = r.punto, l = lado / 2, ve = [[px - l, py - l], [px + l, py - l], [px + l, py + l], [px - l, py + l]].map(([a, b]) => { const q = m.transformPoint(new DOMPoint(a, b, pz)); return enPantalla(vista.lente, q.x, q.y, q.z); });
      const x = ve.reduce((s, q) => s + q[0], 0) / 4, y = Math.min(...ve.map((q) => q[1])), an = el.offsetWidth, al = el.offsetHeight, { u, w } = vista;
      const cx = Math.min(w - an / 2 - 10, Math.max(552 * u + an / 2, x)), cy = Math.max(104 * u + al, y - 11 * u);          // sin pisar la columna de texto ni la cabecera
      // el primero manda (el señalado): si otro lo pisa, se esconde
      const pisa = puestos.some((p) => Math.abs(p.x - cx) < (p.an + an) / 2 + 8 && Math.abs(p.y - cy) < Math.max(p.al, al) + 8);
      el.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -100%)`;
      el.style.setProperty("--fl", `${Math.min(an / 2 - 16, Math.max(16 - an / 2, x - cx))}px`);
      el.dataset.tapado = pisa;
      if (!pisa) puestos.push({ x: cx, y: cy, an, al });
    }
  }, [vista, rotulos]);
  const ponAhora = useRef(pon), cuadro = useRef(0);
  const sigue = useCallback(() => {
    cancelAnimationFrame(cuadro.current);
    const paso = () => { ponAhora.current(); cuadro.current = mundo.current?.getAnimations().length ? requestAnimationFrame(paso) : 0; };
    paso();
  }, []);
  useLayoutEffect(() => { ponAhora.current = pon; pon(); }, [pon]);
  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);

  // ── cámara ──
  const giro = useRef(QUIETO), puesta = useRef(null);
  const mueve = useCallback((cam, transicion) => {
    const el = mundo.current; el.style.transition = transicion; el.style.transform = cssCamara(cam); sigue();
  }, [sigue]);
  useLayoutEffect(() => {
    if (!vista) return;
    const antes = puesta.current, css = cssCamara(vista.cam);
    if (antes?.css === css && antes.clave === clave) return;                       // llegaron datos, pero se mira lo mismo
    puesta.current = { cam: vista.cam, css, clave, tam };
    if (antes && antes.clave === clave && antes.tam !== tam) { mueve(gira(vista.cam, giro.current), "none"); return; }   // cambió la ventana
    giro.current = QUIETO;
    const desde = (cam) => { mueve(cam, "none"); void mundo.current.offsetWidth; };
    if (!antes) { if (entra) desde({ ...vista.cam, rx: vista.cam.rx + 9, rz: vista.cam.rz - 22, s: vista.cam.s * 0.86 }); mueve(vista.cam, entra ? LLEGA : "none"); return; }
    // otro tablero visto igual que el anterior: un pequeño giro hace notar el cambio
    if (antes.clave !== clave && Math.abs(antes.cam.rz - vista.cam.rz) < 2) desde({ ...vista.cam, rz: vista.cam.rz - 13, s: vista.cam.s * 0.94 });
    mueve(vista.cam, VIAJE);
  }, [vista, clave, tam, entra, mueve]);

  // ── arrastrar el fondo gira la maqueta; un toque sin mover elige ──
  const gesto = useRef(null), arrastro = useRef(false), sobre = useRef(null);
  const pieza = (e) => e.target.closest?.("[data-pieza]")?.dataset.pieza || null;
  const avisa = (id) => { if (sobre.current !== id) { sobre.current = id; onSobre(id); } };
  const baja = (e) => { if (e.button === 0 && vista) gesto.current = { x: e.clientX, y: e.clientY, de: giro.current, t: e.timeStamp, vx: 0, ux: e.clientX }; };
  const pasa = (e) => {
    if (!e.buttons && gesto.current) { gesto.current = null; delete caja.current.dataset.girando; }   // se soltó fuera de la ventana
    const g = gesto.current;
    if (!g) { avisa(e.pointerType === "touch" ? null : pieza(e)); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.mueve) {
      if (Math.hypot(dx, dy) < 6) return;
      g.mueve = true; avisa(null); caja.current.setPointerCapture(e.pointerId); caja.current.dataset.girando = "";
    }
    const dt = Math.max(1, e.timeStamp - g.t); g.vx = g.vx * 0.6 + ((e.clientX - g.ux) / dt) * 0.4; g.ux = e.clientX; g.t = e.timeStamp;
    const { rx, rz } = vista.cam;
    giro.current = { z: goma(rz + g.de.z - dx * 0.11, LIMITES.rz) - rz, x: goma(rx + g.de.x - dy * 0.06, LIMITES.rx) - rx };
    mueve(gira(vista.cam, giro.current), "none");
  };
  const suelta = (e) => {
    const g = gesto.current; gesto.current = null;
    if (!g?.mueve) return;
    delete caja.current.dataset.girando;
    arrastro.current = true; setTimeout(() => { arrastro.current = false; });      // el «click» que llega detrás no elige nada
    const { rx, rz } = vista.cam, impulso = e.timeStamp - g.t < 80 ? g.vx * 14 : 0;
    giro.current = { z: dentro(rz + giro.current.z - impulso, LIMITES.rz) - rz, x: dentro(rx + giro.current.x, LIMITES.rx) - rx };
    mueve(gira(vista.cam, giro.current), ASIENTA);
  };

  return (
    <div ref={caja} className="maqueta-escena" style={vista && { perspective: `${vista.lente.p}px`, perspectiveOrigin: `${vista.lente.ox}px ${vista.lente.oy}px` }}
      onPointerDown={baja} onPointerMove={pasa} onPointerUp={suelta} onPointerCancel={suelta} onPointerLeave={() => { if (!gesto.current) avisa(null); }}
      onClick={(e) => { if (!arrastro.current) onToque(pieza(e)); }} role="group" aria-label={etiqueta}>
      {/* con la app en segundo plano no hay cuadros (rafGovernor): al llegar, los rótulos se colocan igual */}
      <div ref={mundo} className="maqueta-mundo" onTransitionEnd={(e) => { if (e.target === e.currentTarget) pon(); }}>{vista && tablero}</div>
      <div className="maqueta-velo" data-puesto={encuadre.cerca || undefined} />
      {vista && rotulos.map((r) => (
        <div key={r.id} ref={(el) => { if (el) textos.current.set(r.id, el); else textos.current.delete(r.id); }} className="maqueta-rotulo" data-pieza={r.pieza} data-fijo={r.fijo || undefined} data-tarde={r.tarde || undefined} aria-hidden="true">
          <span><b>{r.nombre}</b>{r.dato && <i>, {r.dato}</i>}</span>
        </div>
      ))}
    </div>
  );
}
