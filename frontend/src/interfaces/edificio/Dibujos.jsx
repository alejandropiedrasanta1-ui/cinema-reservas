// Lo dibujado del edificio: las siluetas de cada tipo de evento, el cielo con la hora de verdad, la grúa y los fuegos artificiales.
import { useEffect, useRef, useState } from "react";

const TRAZO = { fill: "none", stroke: "currentColor", strokeWidth: 3.6, strokeLinecap: "round", strokeLinejoin: "round" };
const ESCENAS = {
  boda: <g className="ed-baila"><circle cx="42" cy="25" r="6.5" /><path d="M33 80l2-32q0-13 7-14 8 0 9 12l2 34z" /><circle cx="60" cy="28" r="6" /><circle cx="65" cy="24" r="3.5" /><path d="M59 36q-6 2-5 12L42 80h42L67 49q1-11-8-13z" /><path d="M39 40L28 27M57 41L28 27M48 44l14 4" {...TRAZO} /></g>,
  corona: <g className="ed-baila"><path d="M40 21L38 8l7 6 5-9 5 9 7-6-2 13z" /><circle cx="50" cy="29" r="7" /><path d="M50 37q-8 2-7 13-17 8-24 30h62q-7-22-24-30 1-11-7-13z" /><path d="M44 43L30 53M56 43l14 10" {...TRAZO} /></g>,
  atril: <><g className="ed-baila"><circle cx="38" cy="24" r="7.500" /><path d="M24 80V47q0-14 14-14t14 14v33z" /><path d="M48 44l12-10" {...TRAZO} /></g><path d="M50 49h38l-5 8h-6v23H61V57h-6z" /><path d="M70 49l-6-13" {...TRAZO} strokeWidth="2.500" /><circle cx="63" cy="34" r="3.500" /></>,
  globos: <><path d="M10 80V68h80v12zM40 68v-9h20v9zM45 59v-7h10v7z" /><g className="ed-sube"><ellipse cx="26" cy="24" rx="10" ry="13" /><path d="M26 37q3 14-1 31" {...TRAZO} strokeWidth="1.800" /></g><g className="ed-sube ed-tarde"><ellipse cx="50" cy="17" rx="10" ry="13" /><path d="M50 30q-3 12 0 22" {...TRAZO} strokeWidth="1.800" /></g><g className="ed-sube"><ellipse cx="75" cy="26" rx="10" ry="13" /><path d="M75 39q-4 14 1 29" {...TRAZO} strokeWidth="1.800" /></g></>,
  camara: <><path d="M50 46L36 80M50 46l14 34M50 46v34" {...TRAZO} /><path d="M32 22h10l4-6h12l4 6h8v24H32z" /><circle cx="52" cy="34" r="7" className="ed-lente" /><g className="ed-baila"><circle cx="18" cy="40" r="7" /><path d="M6 80V60q0-12 12-12t12 12v20z" /></g></>,
};
const cual = (t) => { const s = String(t || "").toLowerCase(); return /boda|wedd|anivers/.test(s) ? "boda" : /quince|xv|sweet/.test(s) ? "corona" : /corp|confer|lanz|empres|gradu/.test(s) ? "atril" : /fiesta|social|cumple|baby|party/.test(s) ? "globos" : "camara"; };
export const Escena = ({ tipo }) => <svg className="ed-escena" viewBox="0 0 100 80" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="currentColor">{ESCENAS[cual(tipo)]}</g></svg>;

/** amanecer, día, atardecer o noche, según el reloj de la PC. Se mira cada cinco minutos. */
export function useHora() {
  const lee = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; }, [h, setH] = useState(lee);
  useEffect(() => { const x = setInterval(() => { if (!document.hidden) setH(lee()); }, 300000); return () => clearInterval(x); }, []);
  return [h < 5.5 || h >= 19.5 ? "noche" : h < 8 ? "alba" : h < 17 ? "dia" : "ocaso", h];
}
const CERCA = "M0 200V96h34V80h22v16h30V44h12V28h16v16h12v70h40V70h26V54h10V20h6v34h10v16h26v62h44V88h52v26h30V60h18V40h20v20h18v84h48V76h30v-16h24v16h30v54h40V36h14V16h20v20h14v78h44V92h60v30h34V62h24V46h26v16h24v70h36V84h40V68h14v16h40V60h26V44h12V22h8v22h12v16h30v30h34V72h60V200z";
const LEJOS = "M0 200V120h50V92h40v28h52V70h30V56h20v14h30v62h60V100h70v24h44V60h22V34h16v26h22v72h66V98h54v28h42V74h26V50h22v24h26v58h64V104h70v20h40V82h30V66h30v16h30V96h44V70h30V50h20v20h30v40h50V86h70V200z";
export function Cielo({ fase, h }) {
  const deNoche = fase === "noche", p = deNoche ? ((h >= 19.5 ? h - 19.5 : h + 4.5) / 10) : (h - 5.5) / 14;      // de lado a lado del cielo
  return <div className="ed-cielo" aria-hidden="true">
    {deNoche && <svg className="ed-estrellas" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMin slice">{Array.from({ length: 46 }, (_, i) => <circle key={i} cx={(i * 317) % 1000} cy={(i * 131) % 300} r={0.7 + (i % 4) * 0.45} />)}</svg>}
    <i className={deNoche ? "ed-luna" : "ed-sol"} style={{ left: `${66 + p * 28}%`, top: `${30 - Math.sin(Math.PI * Math.min(1, Math.max(0, p))) * 24}%` }} />
    {!deNoche && <><i className="ed-nube" /><i className="ed-nube ed-nube-2" /></>}
    <svg className="ed-lejos" viewBox="0 0 1200 200" preserveAspectRatio="none"><path d={LEJOS} className="ed-l1" /><path d={CERCA} className="ed-l2" /><pattern id="ed-luces" className="ed-l3" width="74" height="58" patternUnits="userSpaceOnUse">{[[6, 8], [28, 8], [50, 22], [17, 22], [61, 36], [28, 36], [6, 50], [39, 50]].map(([x, y]) => <rect key={x + y * 9} x={x} y={y} width="5" height="4" />)}</pattern><path d={CERCA} fill="url(#ed-luces)" /></svg>
  </div>;
}

const NOCHE = ["#ffc766", "#fff4d8", "#ff9a7a", "#a9dcef", "#f0cd7c"], DIA = ["#a5323f", "#b06f14", "#6b2f5c", "#1f6f86", "#fff6df"];
/** Fuegos artificiales pequeños sobre la azotea: dos segundos y se borran. */
export function Fuegos() {
  const ref = useRef(null);
  useEffect(() => {
    const CHISPAS = document.documentElement.dataset.dark === "true" ? NOCHE : DIA, c = ref.current, k = c.getContext("2d"), w = c.clientWidth, h = c.clientHeight, d = Math.min(2, window.devicePixelRatio || 1); c.width = w * d; c.height = h * d; k.scale(d, d);
    const brotes = Array.from({ length: 7 }, (_, i) => ({ t: i * 210, x: w * (0.08 + ((i * 0.37) % 0.56)), y: h * (0.09 + ((i * 0.23) % 0.17)), c: CHISPAS[i % CHISPAS.length], n: 30 + (i % 3) * 8, r: 70 + (i % 3) * 26 }));
    let id = 0; const t0 = performance.now();
    const paso = (t) => {
      const s = t - t0; k.clearRect(0, 0, w, h);
      for (const b of brotes) { const p = (s - b.t) / 1000; if (p < 0 || p > 1) continue; const e = 1 - (1 - p) ** 3; k.globalAlpha = 1 - p * p; k.strokeStyle = b.c; k.lineWidth = 2.8; k.lineCap = "round"; k.beginPath(); for (let i = 0; i < b.n; i++) { const a = (i / b.n) * 6.283, r = b.r * e * (i % 2 ? 1 : 0.66), g = 34 * p * p, l = 9 * (1 - p); k.moveTo(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r + g); k.lineTo(b.x + Math.cos(a) * (r + l), b.y + Math.sin(a) * (r + l) + g); } k.stroke(); }
      if (s < 2400) id = requestAnimationFrame(paso); else k.clearRect(0, 0, w, h);
    };
    id = requestAnimationFrame(paso); return () => cancelAnimationFrame(id);
  }, []);
  return <canvas className="ed-fuegos" ref={ref} aria-hidden="true" />;
}
