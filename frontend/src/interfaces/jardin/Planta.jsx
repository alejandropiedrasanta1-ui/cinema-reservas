// Botánica: cada evento da siempre la misma planta (sale de su id). El tallo y las hojas son lo cobrado; la flor, el tipo de evento.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Briefcase, CalendarDays, Crown, Heart, Monitor, PartyPopper } from "lucide-react";

export const semilla = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const azar = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// pétalo, sombra y centro. El color del tipo se lleva al más cercano de este jardín
const TONOS = { coral: ["#ff6a4d", "#dd4530", "#ffd55c"], ambar: ["#ffab2e", "#ec8110", "#8d3a1f"], agua: ["#1cb0a0", "#0d837c", "#ffd55c"], azul: ["#5478ee", "#3654c4", "#ffd55c"], violeta: ["#7a4fd0", "#5b35ab", "#ffc94a"], blanco: ["#ffffff", "#f0bccb", "#ffc23d"] };
const SECO = ["#b5714f", "#8f5238", "#e2b98a"];
function claveTono(hex) {
  const v = parseInt(String(hex).slice(1, 7), 16) || 0, [r, g, b] = [v >> 16, (v >> 8) & 255, v & 255], mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (d < 45) return "blanco"; const h = (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
  return h < 12 || h > 322 ? "coral" : h < 75 ? "ambar" : h < 200 ? "agua" : h < 246 ? "azul" : "violeta";
}
export const tonoDe = (e) => TONOS[claveTono(e.color)];
const FORMAS = new Map([[Heart, "peonia"], [Crown, "tulipan"], [PartyPopper, "gerbera"], [Briefcase, "campana"], [Monitor, "lirio"], [CalendarDays, "margarita"]]), OTRAS = ["lirio", "margarita", "gerbera", "peonia"];
export const formaDe = (e) => FORMAS.get(e.Icono) || OTRAS[semilla(e.tipo) % 4];

const petalo = (l, w, p = .95) => `M0 0C${w} ${-l * .25} ${w * .85} ${-l * p} 0 ${-l}C${-w * .85} ${-l * p} ${-w} ${-l * .25} 0 0Z`, campana = "M-3-2C-12 4-12 18-17 27-11 25-8 30-4 26-1 31 2 31 4 26 8 30 11 25 17 27 12 18 12 4 3-2z";
const CORONAS = { peonia: [[9, 50, 23, 0, 1], [8, 38, 19, 20, 0], [6, 25, 14, 0, 1], [5, 14, 9, 30, 0]], gerbera: [[17, 50, 8, 0, 1], [15, 38, 7, 11, 0], [12, 23, 5, 0, 1]], margarita: [[13, 48, 11, 0, 0], [13, 34, 6, 14, 1]], lirio: [[3, 58, 15, 0, 1], [3, 56, 15, 60, 0]] };
/** La flor del tipo, centrada en 0,0. abierta = los pétalos salen uno por uno. */
export function Flor({ forma, tono, abierta = true, className = "" }) {
  const [a, b, c] = tono; let i = 0; const P = (d, color, giro, x = 0, y = 0) => { const n = i++; return <g key={n} transform={`translate(${x} ${y}) rotate(${giro})`}><path d={d} className="jd-petalo" style={{ fill: color, "--i": n }} /></g>; };
  return <g className={`jd-flor ${className}`} data-abierta={abierta || undefined} style={{ "--flor": a }}>
    <g className="jd-halo"><circle r="92" /><circle r="66" /></g>
    {forma === "tulipan" ? <>{P(petalo(58, 17), b, -20)}{P(petalo(58, 17), b, 20)}{P(petalo(54, 17), a, -36, 2)}{P(petalo(54, 17), a, 36, -2)}{P(petalo(60, 19), a, 0, 0, 2)}{P(petalo(38, 7), b, 0, 0, -8)}</>
      : forma === "campana" ? <>{[[0, -4, 0], [-25, 8, 14], [25, 8, -14], [-14, 32, 8], [16, 34, -8]].map(([x, y, g], k) => <g key={k}><path d={`M0-16Q${x} -20 ${x} ${y}`} className="jd-pedunculo" />{P(campana, k % 2 ? b : a, g, x, y)}</g>)}</>
        : <>{CORONAS[forma].map(([n, l, w, giro, cual]) => Array.from({ length: n }, (_, k) => P(petalo(l, w, forma === "lirio" ? .6 : .95), cual ? b : a, giro + (360 * k) / n)))}
          {forma === "lirio" ? <g className="jd-petalo jd-centro" style={{ "--i": 7 }}>{[-32, 0, 32].map((g) => <g key={g} transform={`rotate(${g})`}><path d="M0 0V-32" className="jd-estambre" /><ellipse cy="-34" rx="3" ry="5" fill={c} /></g>)}</g> : <g className="jd-petalo jd-centro" style={{ "--i": i }}><circle r={forma === "peonia" ? 6 : 13} fill={c} />{forma !== "peonia" && <circle r="8.5" className="jd-polvo" />}</g>}</>}
  </g>;
}
const Semillas = () => <g className="jd-cabeza">{Array.from({ length: 13 }, (_, k) => <g key={k} transform={`rotate(${-90 + k * 15})`}><path d="M0 0V-36" /><circle cy="-38" r="4" /></g>)}<path d="M-15 0C-15 17 15 17 15 0 9-8-9-8-15 0z" className="jd-capsula" /></g>;

/** Geometría del tallo: camino, punto a una fracción de su largo y cuánto ha crecido. */
export function geometria(e, alto, dx = 0) {
  const r = azar(semilla(e.id)), a = (r() - .5) * alto * .26, P = [[0, 0], [a, -alto * .36], [dx - a * .7, -alto * .66], [dx, -alto]], pts = [];
  for (let i = 0; i <= 36; i++) { const t = i / 36, u = 1 - t, b = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; pts.push([0, 1].map((k) => b.reduce((s, v, j) => s + v * P[j][k], 0))); }
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const punto = (f) => { const l = f * L[36]; let i = 1; while (i < 36 && L[i] < l) i++; const k = (l - L[i - 1]) / (L[i] - L[i - 1] || 1), [p, q] = [pts[i - 1], pts[i]]; return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k, a: Math.atan2(q[0] - p[0], p[1] - q[1]) * 57.3 }; };
  const lista = e.total > 0 && e.falta <= 0, g = e.total > 0 ? .26 + .74 * e.parte : .26;
  return { d: `M${P[0]}C${P[1].map((v) => v.toFixed(1))} ${P[2].map((v) => v.toFixed(1))} ${P[3].map((v) => v.toFixed(1))}`, punto, g, lista, punta: punto(g) };
}
function Hoja({ l, tipo }) {
  if (tipo === 2) return <>{[.3, .5, .7, .88].map((k) => [-1, 1].map((s) => <g key={`${k}${s}`} transform={`translate(0 ${-l * k}) rotate(${s * 56})`}><path d={petalo(l * .42 * (1.25 - k * .6), l * .12)} className={s > 0 ? "jd-h1" : "jd-h2"} /></g>))}<g transform={`translate(0 ${-l * .94})`}><path d={petalo(l * .3, l * .1)} className="jd-h1" /></g><path d={`M0 0V${-l}`} className="jd-nervio" /></>;
  const w = l * (tipo ? .46 : .27), p = tipo ? .82 : .62; return <><path d={petalo(l, w, p)} className="jd-h1" /><path d={`M0 0C${w} ${-l * .25} ${w * .85} ${-l * p} 0 ${-l}Z`} className="jd-h2" /><path d={`M0 0V${-l * .86}`} className="jd-nervio" /></>;
}
/** La planta viva. alto y dx en sus unidades; raiz = hondura; nombres = rotular las raíces; fija = sin brotar al entrar. */
export function Planta({ e, alto = 300, dx = 0, raiz = 0, abre = 26, nombres, crece = true, d = 0, fantasma, letra = 16 }) {
  const [brota, setBrota] = useState(false), h = semilla(e.id); useEffect(() => { const x = requestAnimationFrame(() => setBrota(true)); return () => cancelAnimationFrame(x); }, []);
  const m = useMemo(() => {
    const G = geometria(e, alto, dx), r = azar(h ^ 77), n = Math.round(alto / 42) + (h % 3), tipo = (h >>> 3) % 3, lado = r() > .5 ? 1 : -1;
    return { ...G, tipo, hojas: Array.from({ length: n }, (_, i) => { const t = .1 + (i * .78) / n + r() * .03, p = G.punto(t), s = i % 2 ? lado : -lado; return { t, l: (54 - t * 22) * (.85 + r() * .4), giro: p.a + s * (48 + r() * 26), ...p }; }), ramas: [.46, .66].map((t, i) => { const p = G.punto(t), s = i ? lado : -lado, w = 34 + r() * 20, k = 46 + r() * 22; return { t, ...p, x2: p.x + s * w, y2: p.y - k, s, q: `M${p.x} ${p.y}Q${p.x + s * w * .9} ${p.y - k * .2} ${p.x + s * w} ${p.y - k}` }; }) };
  }, [e.id, e.parte, e.falta, e.total, alto, dx, h]);      // eslint-disable-line react-hooks/exhaustive-deps
  const vive = brota && crece, g = vive ? m.g : 0, tono = e.pasado ? SECO : tonoDe(e), forma = formaDe(e), punta = vive ? m.punta : m.punto(.02), seca = e.pasado, k = e.equipo?.length || 0, ra = azar(h ^ 5);
  return <g className="jd-viva" data-seca={seca || undefined} style={{ "--d": `${d}ms`, "--flor": tono[0] }}>
    {raiz > 0 && <g className="jd-raices">{(k ? e.equipo : [0, 0, 0]).map((p, i) => { const n = k || 3, x = (i - (n - 1) / 2) * abre, y = raiz * (k ? (nombres && n > 1 && i % 2 ? .62 : .9) - ra() * .12 : .34), x1 = x * .18 + (ra() - .5) * 14; const cam = `M0 0C${x1} ${y * .4} ${x} ${y * .45} ${x} ${y}`; return <g key={p?.id || i} data-pagado={!p || p.pagado || undefined} data-suelta={!p || undefined}><path d={cam} pathLength="1" className="jd-raiz" style={{ strokeDashoffset: vive ? 0 : 1 }} />{!!p && <><path d={`M${x * .62} ${y * .5}q${ra() * 10 - 16} 4 ${-12 - ra() * 6} 15M${x * .93} ${y * .72}q12 2 ${11 + ra() * 8} 13`} className="jd-raicilla" /><circle cx={x} cy={y} r="5" className="jd-nudo" />{nombres && <text x={x} y={y + 5 + letra} className="jd-rotulo" style={{ fontSize: letra }}>{p.nombre.split(" ")[0]}</text>}</>}</g>; })}</g>}
    {fantasma && <path d={m.d} className="jd-fantasma" />}
    <path d={m.d} pathLength="1" className="jd-tallo" style={{ "--g": g }} />
    {m.ramas.map((x) => <g key={x.t}><path d={x.q} pathLength="1" className="jd-tallo jd-rama" style={{ "--g": g > x.t + .06 ? 1 : 0 }} /><g transform={`translate(${x.x2} ${x.y2}) rotate(${x.s * 14})`}><g className="jd-brote" data-on={g > x.t + .1 || undefined}>{m.lista && !seca ? <g transform="scale(.42)"><Flor forma={forma} tono={tono} abierta={vive} /></g> : <path d={petalo(21, 8)} className="jd-h1" />}</g></g></g>)}
    {m.hojas.map((x, i) => <g key={i} transform={`translate(${x.x.toFixed(1)} ${x.y.toFixed(1)}) rotate(${x.giro.toFixed(1)})`}><g className="jd-hoja" data-on={g > x.t + .02 || undefined} style={{ "--i": i }}><Hoja l={x.l} tipo={m.tipo} /></g></g>)}
    <g className="jd-punta" style={{ transform: `translate(${punta.x.toFixed(1)}px, ${punta.y.toFixed(1)}px) rotate(${(punta.a * .6).toFixed(1)}deg)` }}>
      <g className="jd-capullo" data-on={(vive && !m.lista && e.total > 0 && e.parte >= .5) || undefined}><path d={petalo(36, 14)} style={{ fill: tono[0] }} /><path d={petalo(36, 7)} style={{ fill: tono[1] }} /><g transform="rotate(-24)"><path d={petalo(24, 9)} className="jd-h1" /></g><g transform="rotate(24)"><path d={petalo(24, 9)} className="jd-h2" /></g></g>
      {!m.lista && <g className="jd-hoja" data-on={(vive && !(e.parte >= .5 && e.total > 0)) || undefined}><g transform="rotate(-26)"><path d={petalo(26, 8)} className="jd-h1" /></g><g transform="rotate(26)"><path d={petalo(26, 8)} className="jd-h2" /></g></g>}
      {m.lista && (seca ? <g className="jd-hoja" data-on={vive || undefined}><Semillas /></g> : <Flor forma={forma} tono={tono} abierta={vive} />)}
    </g>
  </g>;
}

// ── piezas sueltas ──
export const Regadera = (p) => <svg viewBox="0 0 170 130" aria-hidden="true" {...p}><path d="M92 40C100 4 160 8 158 62 156 92 140 100 130 102" className="jd-asa" /><path d="M66 38h70l8 78a8 8 0 0 1-8 8H68a8 8 0 0 1-8-8z" className="jd-lata" /><path d="M62 96L22 40l-9 6 44 68z" className="jd-lata" /><path d="M3 48l25-22 6 12-22 21z" className="jd-roseta" /><path d="M62 60h78M61 74h80" className="jd-aro" /></svg>;
export const Brote = (p) => <svg viewBox="-20 -34 40 34" aria-hidden="true" {...p}><path d="M0 0C1-8 0-12 0-16" className="jd-tallo" style={{ "--g": 1 }} /><g transform="translate(0 -14) rotate(-52)"><path d={petalo(21, 9)} className="jd-h1" /></g><g transform="translate(0 -14) rotate(48)"><path d={petalo(21, 9)} className="jd-h2" /></g></svg>;
const FRONDA = "M0 0C-10-60-120-90-150-190-160-240-140-300-96-352L-60-318-78-372C-58-396-30-420 0-440 30-420 58-396 78-372L60-318 96-352C140-300 160-240 150-190 120-90 10-60 0 0Z";
/** Hojas grandes que cruzan al cambiar de pantalla. */
export const Frondas = () => <div className="jd-frondas" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <svg key={i} viewBox="-170 -450 340 460" style={{ "--i": i, top: `${(i % 3) * 30 - 12}%` }}><path d={FRONDA} className={i % 2 ? "jd-h1" : "jd-h2"} /><path d="M0 0V-420M0-90L-104-190M0-90L104-190M0-180L-126-284M0-180L126-284M0-270L-72-356M0-270L72-356" className="jd-nervio" /></svg>)}</div>;

/** Medida viva de una caja: [ancho, alto]. */
export function useMedida(ref) {
  const [m, setM] = useState([0, 0]);
  useLayoutEffect(() => { const el = ref.current, mide = () => setM((a) => (a[0] === el.clientWidth && a[1] === el.clientHeight ? a : [el.clientWidth, el.clientHeight])); mide(); const ob = new ResizeObserver(mide); ob.observe(el); return () => ob.disconnect(); }, [ref]);
  return m;
}
/** Sube cada vez que ese evento recibe un pago (y vuelve a 0 cuando termina el riego). */
export function useRiego(e, quieto) {
  const antes = useRef({}), [n, setN] = useState(0);
  useLayoutEffect(() => { const a = antes.current; antes.current = { id: e?.id, pagado: e?.pagado }; if (e && !quieto && a.id === e.id && e.pagado > a.pagado) setN((x) => x + 1); }, [e, quieto]);
  useEffect(() => { if (!n) return undefined; const x = setTimeout(() => setN(0), 2600); return () => clearTimeout(x); }, [n]);
  return n;
}
