// Las figuras: cada evento es un cuadro de 2 × 2 losetas. El tipo elige las piezas, lo pagado cierra el aro y,
// cuando ya no falta nada, las cuatro losetas giran hasta encajar en un círculo.
import { useEffect, useState } from "react";

export const suma = (s) => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.charCodeAt(0), 16777619); return a >>> 0; };
export const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : t("Ya pasó", "Done"));
const CUARTO = "M0 0H100A100 100 0 0 1 0 100Z", OTRAS = { t: "M0 0L100 100H0Z", b: "M0 0H100V20H0ZM0 40H100V60H0ZM0 80H100V100H0Z", d: "M50 0A50 50 0 0 1 50 100A50 50 0 0 1 50 0Z", s: "M0 50A50 50 0 0 1 100 50ZM0 100A50 50 0 0 1 100 100Z", c: "M0 0H100V100H0Z" };
const ENCAJE = [2, 3, 1, 0];       // giro de cada loseta para que las cuatro hagan el círculo
const PLANES = { Boda: ["q2", "q0", "q0", "q2"], Quinceañera: ["t0", "t3", "q1", "q1"], "Fiesta Social": ["d0", "q1", "q3", "t2"], "Evento Corporativo": ["b0", "q2", "q0", "b1"], Otro: ["q1", "q1", "q1", "q1"] }, SUELTOS = [["s0", "q0", "q2", "d0"], ["q2", "q2", "q2", "q2"], ["t1", "q0", "b0", "q3"], ["q0", "s1", "t0", "q2"]];
const planDe = (e) => PLANES[e.tipo] || PLANES[e.tipoNombre] || SUELTOS[suma(e.tipoNombre) % SUELTOS.length];
/** Lo cerca que está el evento da el tamaño: hoy = 1, dentro de tres meses = .66 */
export const escala = (e) => (e.dias === null || e.dias < 0 ? .7 : 1 - Math.min(.34, Math.max(0, e.dias - 7) / 90 * .34));

export function Figura({ e, className = "" }) {
  const listo = e.falta <= 0, plan = planDe(e);
  return <svg className={`fo-fig ${className}`} viewBox="0 0 200 200" aria-hidden="true" data-listo={listo || undefined}>
    {plan.map(([forma, giro], k) => <g key={k} transform={`translate(${(k % 2) * 100} ${(k >> 1) * 100})`} className={k % 3 ? "fo-a" : "fo-b"} style={{ "--k": k }}>
      <path d={CUARTO} className="fo-loseta" data-fuera={(!listo && forma !== "q") || undefined} style={{ "--q": ENCAJE[k] + (listo ? 0 : +giro) }} />{forma !== "q" && <path d={OTRAS[forma]} className="fo-loseta" data-fuera={listo || undefined} style={{ "--q": +giro }} />}</g>)}
    <circle cx="100" cy="100" r="62" className="fo-aro" pathLength="1" style={{ "--v": e.parte }} /><circle cx="100" cy="100" r="62" className="fo-aro-fin" /></svg>;
}
/** Un punto por cada 25 invitados. */
export const Puntos = ({ n }) => { const k = Math.min(20, Math.ceil(n / 25)); return k > 0 && <svg className="fo-puntos" viewBox={`0 0 50 ${Math.ceil(k / 5) * 10}`} style={{ "--f": Math.ceil(k / 5) }} aria-hidden="true">{Array.from({ length: k }, (_, i) => <circle key={i} cx={(i % 5) * 10 + 4} cy={Math.floor(i / 5) * 10 + 4} r="3.4" />)}</svg>; };

const ADORNOS = [
  <path key="a" className="fo-a" d="M0 0H200A200 200 0 0 1 0 200Z" />,
  <g key="b"><path className="fo-a" d="M0 100A100 100 0 0 1 200 100Z" /><path className="fo-b" d="M0 200A100 100 0 0 1 200 200Z" /></g>,
  <g key="c"><circle className="fo-a" cx="100" cy="100" r="100" /><path className="fo-b" d="M100 0A100 100 0 0 1 100 200Z" /></g>,
  <g key="d"><path className="fo-a" d="M0 200L200 0V200Z" /><circle className="fo-b" cx="50" cy="50" r="50" /></g>,
  <g key="e">{[0, 1, 2, 3].map((i) => <path key={i} className={i % 2 ? "fo-b" : "fo-a"} d={`M${i * 50} 0H${i * 50 + 25}V200H${i * 50}Z`} />)}</g>,
  <g key="f">{[200, 150, 100, 50].map((r, i) => <path key={r} className={i % 2 ? "fo-fo" : i ? "fo-b" : "fo-a"} d={`M0 200V${200 - r}A${r} ${r} 0 0 1 ${r} 200Z`} />)}</g>,
  <g key="g"><path className="fo-a" d="M0 0H100A100 100 0 0 1 0 100ZM200 200H100A100 100 0 0 1 200 100Z" /><path className="fo-b" d="M200 0V100A100 100 0 0 1 100 0ZM0 200V100A100 100 0 0 1 100 200Z" /></g>,
];
/** Módulo sin evento: solo dibujo, para que el cartel quede lleno. */
export const Adorno = ({ n }) => <svg className="fo-adorno" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g style={{ "--q": (n >>> 4) % 4 }}>{ADORNOS[n % ADORNOS.length]}</g></svg>;

// ── tótems del equipo: piezas apiladas; [alto, dibujo en 100 de ancho] ──
const PIEZAS = [[50, "M0 50A50 50 0 0 1 100 50Z"], [50, "M0 0A50 50 0 0 0 100 0Z"], [26, "M0 0H100V26H0Z"], [44, "M50 0L100 44H0Z"], [44, "M0 0H100L50 44Z"], [22, "M18 0H82V22H18Z"], [40, "M20 0H80A20 20 0 0 1 80 40H20A20 20 0 0 1 20 0Z"], [50, "M0 0H50A50 50 0 0 1 0 50ZM50 50A50 50 0 0 1 100 0V50Z"], [54, "M0 0H100V54A50 50 0 0 0 0 54Z"]];
/** Más alto cuanto más le debes. Las piezas salen de su nombre: siempre son las mismas. */
export function Totem({ p, tope }) {
  const s = suma(p.nombre), meta = 26 + 150 * (p.debe > 0 ? Math.max(.12, p.debe / tope) : 0); let y = 0, r = s, antes = -1;
  const l = Array.from({ length: 9 }, (_, i) => { r = Math.imul(r ^ (r >>> 13), 1274126177) >>> 0; let k = r % PIEZAS.length; if (k === antes) k = (k + 1) % PIEZAS.length; antes = k; const [alto, d] = PIEZAS[k], va = y === 0 || y + alto <= meta; if (va) y += alto; return { d, va, y, i }; });
  return <svg className="fo-totem" viewBox="-6 -262 112 262" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    {l.map((x) => <path key={x.i} d={x.d} className={["fo-a", "fo-b", "fo-c"][(x.i + s) % 3]} data-fuera={!x.va || undefined} style={{ "--y": `${-x.y}px`, "--k": x.i }} />)}
    <g className="fo-cabeza" style={{ "--y": `${-y}px` }}><circle cx="50" cy="-40" r="40" className="fo-c" />{p.foto ? <image href={p.foto} x="10" y="-80" width="80" height="80" preserveAspectRatio="xMidYMid slice" /> : <text x="50" y="-24" textAnchor="middle">{p.nombre.slice(0, 1).toUpperCase()}</text>}</g></svg>;
}

// ── figuras del menú y de las pestañas (100 × 100) ──
export const SIGNOS = {
  agenda: <><path d="M0 0H48V48H0Z" /><path d="M52 0H100A48 48 0 0 1 52 48Z" /><path d="M48 52V100A48 48 0 0 1 0 52Z" /><circle cx="76" cy="76" r="24" /></>, lista: <path d="M0 4H100V28H0ZM0 38H72V62H0ZM0 72H100V96H0Z" />, equipo: <><circle cx="50" cy="24" r="24" /><path d="M0 100A50 48 0 0 1 100 100Z" /></>, metas: <path d="M0 100V70H28V100ZM36 100V38H64V100ZM72 100V0A28 28 0 0 1 100 28V100Z" />,
  datos: <path d="M0 48A50 48 0 0 1 100 48ZM0 52H100A50 48 0 0 1 0 52Z" />, apariencia: <><path d="M50 0A50 50 0 0 0 50 100Z" /><path d="M56 0H100V44H56ZM56 100L100 100L56 54Z" /></>, ajustes: <path fillRule="evenodd" d="M0 0H100V100H0ZM50 18A32 32 0 0 0 50 82A32 32 0 0 0 50 18Z" />, actualizaciones: <path d="M50 0L100 52H0ZM32 58H68V100H32Z" />,
};
export const Signo = ({ id }) => <svg className="fo-signo" viewBox="0 0 100 100" aria-hidden="true">{SIGNOS[id]}</svg>;

/** Cambio de pantalla: losetas que crecen como cuartos de círculo, tapan, y se van por la esquina contraria. */
export function useBarrido({ vista, id, pagina, quieto }) {
  const clave = `${vista}/${id}`, [m, setM] = useState({ clave, vista, id, pagina, fase: "" }), igual = m.clave === clave;
  if (igual && m.pagina !== pagina) setM({ ...m, pagina });
  useEffect(() => { if (igual) return undefined; const x = setTimeout(() => setM({ clave, vista, id, pagina: null, fase: "abre" }), quieto ? 0 : 200); return () => clearTimeout(x); }, [igual, clave, vista, id, quieto]);
  useEffect(() => { if (m.fase !== "abre") return undefined; const x = setTimeout(() => setM((a) => ({ ...a, fase: "" })), 260); return () => clearTimeout(x); }, [m.fase, m.clave]);
  return quieto ? { vista, id, pagina, fase: "" } : { ...m, fase: igual ? m.fase : "cierra" };
}
