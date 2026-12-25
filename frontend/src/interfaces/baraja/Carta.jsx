// Los dibujos de la baraja, hechos con los datos: palos (tipo de evento o de trabajo), figuras, fichas y el reparto.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Briefcase, Cake, CalendarDays, Camera, Crown, Film, Gem, Gift, Heart, Monitor, PartyPopper, Star } from "lucide-react";

const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const PALOS = {
  corazon: "M12 21.500C5 15.800 1.800 12 1.800 7.900c0-3.200 2.400-5.400 5.300-5.400 2.100 0 3.900 1.200 4.900 3.100 1-1.900 2.800-3.100 4.900-3.100 2.900 0 5.300 2.200 5.300 5.400 0 4.100-3.200 7.900-10.200 13.600z",
  corona: `M3.600 8.200l4.300 4.200L12 4.600l4.100 7.800 4.300-4.200L19 18H5zM5 19.300h14v2.700H5z${o(12, 3.4, 1.9)}${o(2.9, 7, 1.8)}${o(21.1, 7, 1.8)}`,
  globo: "M12 1.500c4.300 0 7.300 3.200 7.300 7.400 0 4-2.900 7.400-6 8.200l1.500 2.400h-2v3.200h-1.600v-3.200h-2l1.500-2.400c-3.100-.800-6-4.200-6-8.200 0-4.200 3-7.400 7.300-7.400zM8 8.900c0-2 1.200-3.600 3-4.100-3.200-.4-5 2.200-4.600 4.700z",
  maletin: "M9 3h6a2 2 0 0 1 2 2v1.800h3.500A1.500 1.500 0 0 1 22 8.300v4.900h-8v-1.700h-4v1.700H2V8.300a1.500 1.500 0 0 1 1.500-1.500H7V5a2 2 0 0 1 2-2zm.3 2v1.800h5.400V5zM2 14.700h8v1.800h4v-1.800h8v4.800a1.500 1.500 0 0 1-1.500 1.500h-17A1.500 1.500 0 0 1 2 19.500z",
  pantalla: "M11 1.500h2v2h8.500V15H15l3.500 7h-2.700L13 16.300V20h-2v-3.700L8.200 22H5.500L9 15H2.500V3.500H11z",
  camara: `M8.700 3.800h6.600l1.600 2.700H20a2 2 0 0 1 2 2v9.700a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.500a2 2 0 0 1 2-2h3.100z${o(12, 13, 4.700)}${o(12, 13, 2.300)}`,
  estrella: "M12 1.500l3.100 6.800 7.400.8-5.500 5 1.500 7.300L12 17.700l-6.500 3.700L7 14.100l-5.500-5 7.400-.8z",
  rombo: "M12 1l8.500 11L12 23 3.500 12z",
  video: "M3 5.500h11a2 2 0 0 1 2 2v2.700l6.500-3.900v11.400L16 13.800v2.700a2 2 0 0 1-2 2H3a1.500 1.500 0 0 1-1.500-1.500V7A1.500 1.500 0 0 1 3 5.500z",
  dron: `${[[4.8, 4.8], [19.2, 4.8], [4.8, 19.2], [19.2, 19.2]].map(([x, y]) => o(x, y, 4) + o(x, y, 1.7)).join("")}M7.2 8.6L8.6 7.2 10.4 9H13.6L15.4 7.2 16.8 8.6 15 10.4V13.6L16.8 15.4 15.4 16.8 13.6 15H10.4L8.6 16.8 7.2 15.4 9 13.6V10.4z`,
  moneda: `${o(12, 12, 11)}M12 4.200l2.400 5.200 5.700.6-4.300 3.800 1.200 5.600L12 16.500l-5 2.900 1.200-5.600L3.900 10l5.700-.6z`,
  copa: "M4.500 1.500h15v5c0 4.700-2.300 7.700-5.700 8.500v3H17l1.200 4.500H5.800L7 18h3.200v-3C6.800 14.200 4.500 11.200 4.500 6.500z",
  espada: "M12 .8l2.500 3.700v9h5v2.700h-5.700v2.500h1.700v4.500H8.500v-4.500h1.700v-2.500H4.500v-2.700h5v-9z",
};
const ICONOS = new Map([[Heart, "corazon"], [Crown, "corona"], [PartyPopper, "globo"], [Briefcase, "maletin"], [Monitor, "pantalla"], [CalendarDays, "camara"], [Camera, "camara"], [Film, "video"], [Star, "estrella"], [Gem, "rombo"], [Gift, "rombo"], [Cake, "corona"]]);
const ROJOS = ["corazon", "corona", "globo", "rombo", "moneda", "copa", "estrella"];
export const paloDeRol = (rol) => (/fot[oó]|photo/i.test(rol) ? "camara" : /v[ií]de|edi|film|cine/i.test(rol) ? "video" : /dron/i.test(rol) ? "dron" : "estrella");
const claveDe = (e) => e.palo || ICONOS.get(e.Icono) || "";
export const esRojo = (e) => ROJOS.includes(claveDe(e));
/** El palo del evento. Si el tipo tiene un icono propio que no está en la baraja, se usa ese icono. */
export function Palo({ de, ...p }) {
  const k = claveDe(de), Icono = de.Icono;
  if (!k && Icono) return <Icono className="bj-palo bj-palo-linea" strokeWidth={2.6} aria-hidden="true" {...p} />;
  return <svg viewBox="0 0 24 24" className="bj-palo" aria-hidden="true" {...p}><path d={PALOS[k || "camara"]} fillRule="evenodd" /></svg>;
}

const semilla = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const TRAMAS = ["0 9", "3 7", "12 6", "1 6"], RIZOS = ["M58 118C58 92 70 88 70 70 70 54 55 53 56 65 57 72 65 71 64 65", "M72 112C56 100 54 84 65 74 76 64 68 50 59 58 54 64 61 70 65 65", "M57 116V84C57 66 74 70 74 58 74 49 61 48 61 57M57 100C67 98 72 92 72 84"];
const MANGAS = [["M51 140C76 133 96 146 104 177", "M51 162C64 158 76 165 81 177"], ["M88 109C84 132 70 146 51 150", "M103 120C100 150 84 166 62 177"], ["M66 112L66 177", "M88 107L88 177"]], CUELLOS = ["M95 105L125 128 155 105 164 116 125 146 86 116z", "M92 107C100 128 150 128 158 107L168 116C156 146 94 146 82 116z", "M97 103L109 124 125 110 141 124 153 103 163 118 141 142 125 128 109 142 87 118z"];
// media figura; la otra mitad es la misma girada, como en la baraja inglesa
function Media({ e, h, medallon }) {
  const n = 3 + 2 * (h % 3), tr = (i) => TRAMAS[(h >>> (4 + 2 * i)) & 3], mangas = MANGAS[(h >>> 8) % 3], botones = Math.min(4, e.equipo?.length || 0);
  const corona = Array.from({ length: n }, (_, i) => { const x = 101 + (48 * i) / (n - 1); return [x, 33 + 9 * Math.abs(i / (n - 1) - .5) * 2]; }), dos = (hijos) => <>{hijos}<g transform="matrix(-1 0 0 1 250 0)">{hijos}</g></>;
  return <g>
    {dos(<><path d={RIZOS[(h >>> 12) % 3]} className="bj-rizo" /><path d="M78 47c10-1 16-7 17-17-10 1-16 7-17 17z" className="bj-c" /><circle cx="82" cy="92" r="4" className="bj-b" /></>)}
    <path d="M51 177V136C51 119 76 112 101 107H149C174 112 199 119 199 136V177z" className="bj-a" />
    {dos(mangas.map((d, i) => <g key={i}><path d={d} className="bj-manga" /><path d={d} className={i ? "bj-manga2 bj-tela2" : "bj-manga2"} /><path d={d} className="bj-trama" strokeDasharray={tr(i)} /></g>))}
    <path d="M110 120H140L145 177H105z" className="bj-b" /><path d={CUELLOS[(h >>> 10) % 3]} className="bj-d" /><path d={CUELLOS[(h >>> 10) % 3]} className="bj-trama bj-tinta bj-fina" strokeDasharray="0 8" />
    {Array.from({ length: botones }, (_, i) => <circle key={i} cx="125" cy={150 + i * 7.6 - Math.max(0, botones - 2) * 3} r="2.9" className="bj-a" />)}
    <path d={`M99 62L${corona.map(([x, y], i) => `${x} ${y}${i < n - 1 ? `L${x + 24 / (n - 1)} 51` : ""}`).join("L")}L151 62z`} className="bj-b" />{corona.map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.6" className="bj-a" />)}
    <circle cx="125" cy="86" r="31" className="bj-b" /><circle cx="125" cy="86" r="27.2" className="bj-trama bj-tinta bj-fina" strokeDasharray="0 5.7" /><circle cx="125" cy="86" r="23.5" className="bj-d" />
    {medallon ? <text x="125" y="97" className="bj-inicial">{medallon}</text> : <Palo de={e} x="109" y="70" width="32" height="32" />}
  </g>;
}
/** Figura simétrica: el palo va en el medallón, los botones son el equipo y lo demás sale del id. */
export function Figura({ e, medallon }) {
  const h = semilla(e.id);
  return <g><rect x="50" y="26" width="150" height="298" rx="5" className="bj-marco" /><Media e={e} h={h} medallon={medallon} /><g transform="rotate(180 125 175)"><Media e={e} h={h} medallon={medallon} /></g><path d="M50 166H200V184H50z" className="bj-b" /><path d="M54 175H197" className="bj-trama bj-tinta" strokeDasharray={h & 1 ? "10 7" : "0 9"} /></g>;
}
/** El filo dorado: da la vuelta a la carta según lo cobrado. */
export const Filo = ({ v }) => <rect x="5" y="5" width="240" height="340" rx="15" pathLength="1" className="bj-filo" style={{ "--v": v > .004 ? Math.min(1, v) : 0 }} />;
export function Esquinas({ indice, de }) {
  const una = <><text x="28" y="43" className="bj-indice" style={String(indice).length > 2 ? { fontSize: 21 } : undefined}>{indice}</text><Palo de={de} x="16" y="51" width="24" height="24" /></>;
  return <>{una}<g transform="rotate(180 125 175)">{una}</g></>;
}
/** Carta de cara: índice (el día), palo, figura, nombre en la cinta y filo. */
export function Naipe({ e, indice, medallon, cinta, titulo: Nombre = "span", children, ...p }) {
  return <span className="bj-naipe" data-rojo={esRojo(e) || undefined} {...p}><svg viewBox="0 0 250 350" aria-hidden="true">{children || <Figura e={e} medallon={medallon} />}<Esquinas indice={indice ?? (e.dia || "?")} de={e} /><Filo v={e.total === 0 && e.falta === 0 ? 0 : e.parte} /></svg>{cinta && <Nombre className="bj-cinta"><span>{cinta}</span></Nombre>}</span>;
}
const FILAS = { 1: [], 2: [], 3: [], 4: [0, 1], 5: [0, 1], 6: [0, .5, 1], 7: [0, .5, 1], 8: [0, .5, 1], 9: [0, .333, .667, 1], 10: [0, .333, .667, 1] }, CENTRO = { 1: [.5], 2: [0, 1], 3: [0, .5, 1], 5: [.5], 7: [.25], 8: [.25, .75], 9: [.5], 10: [.167, .833] };
/** Los puntos de una carta de número, colocados como en la baraja de verdad. */
export function Puntos({ n, de }) {
  const g = n === 1 ? 112 : 54, y = (v) => 58 + v * 234 - g / 2;
  return <g>{[...(FILAS[n] || []).flatMap((v) => [[82, v], [168, v]]), ...(CENTRO[n] || []).map((v) => [125, v])].map(([x, v]) => <g key={`${x} ${v}`} transform={v > .5 ? `rotate(180 ${x} ${58 + v * 234})` : undefined}><Palo de={de} x={x - g / 2} y={y(v)} width={g} height={g} /></g>)}</g>;
}

/** Pilas de fichas: v (0 a 1) son las que están puestas; las demás esperan arriba y caen cuando v sube. */
export function Fichas({ v, cols = 3, alto = 8, hueco = true, className = "" }) {
  const n = cols * alto, hay = v >= .9995 ? n : v > 0 ? Math.max(1, Math.min(n - 1, Math.round(v * n))) : 0, [p, setP] = useState({ n: 0, de: 0 });
  useEffect(() => { const x = requestAnimationFrame(() => setP((a) => (a.n === hay ? a : { n: hay, de: a.n }))); return () => cancelAnimationFrame(x); }, [hay]);
  const base = (c) => 26 + alto * 11 + (c % 2 ? 15 : 0), orden = Array.from({ length: cols }, (_, c) => c).sort((a, b) => (a % 2) - (b % 2));
  return <svg viewBox={`0 0 ${cols * 74 + 8} ${alto * 11 + 72}`} className={`bj-fichas ${className}`} aria-hidden="true">{orden.map((c) => <g key={c} transform={`translate(${41 + c * 74} ${base(c)})`}>
    {hueco && <path d={`M-32 0v${-alto * 11 + 11}a32 12 0 0 1 64 0v${alto * 11 - 11}a32 12 0 0 1-64 0z`} className="bj-hueco" />}
    {Array.from({ length: alto }, (_, k) => { const i = c * alto + k, on = i < p.n; return <g key={k} transform={`translate(${((i * 7) % 5) - 2} ${-k * 11})`}><g className={`bj-chapa bj-f${c % 4}`} data-on={on || undefined} style={{ transitionDelay: `${Math.min(14, on ? Math.max(0, i - p.de) : Math.max(0, p.de - 1 - i)) * 32}ms` }}>
      <path d="M-32 0v10a32 12 0 0 0 64 0V0z" /><path d="M-32 5a32 12 0 0 0 64 0" className="bj-muesca" /><ellipse rx="32" ry="12" className="bj-tapa" /><ellipse rx="26" ry="9" className="bj-borde" /><ellipse rx="17" ry="5.600" className="bj-ojo" /></g></g>; })}</g>)}</svg>;
}

const enVentana = (r) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
/** Al entrar a una pantalla, sus cartas ([data-carta]) salen del mazo; al irse, se recogen en el centro. */
export function useReparto(ref, quieto) {
  useLayoutEffect(() => {
    const el = ref.current, aire = el?.closest(".bj")?.querySelector(".bj-aire"); if (quieto || !el || !aire) return undefined;
    const z = aire.getBoundingClientRect(), cx = z.left + z.width / 2, cy = z.top + z.height * .4, cartas = () => [...el.querySelectorAll("[data-carta]")].map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => enVentana(r)).slice(0, 26);
    const van = cartas(); van.forEach(([x, r], i) => x.animate([{ transform: `translate(${cx - r.left - r.width / 2}px, ${cy - r.top - r.height / 2}px) rotate(${(i % 5) * 9 - 18}deg) scale(.6)`, opacity: 0 }, { opacity: 1, offset: .25 }, {}], { duration: 460, delay: 170 + (i * Math.min(260, van.length * 40)) / van.length, easing: "cubic-bezier(.23, 1, .32, 1)", fill: "backwards" }));
    return () => cartas().slice(0, 14).forEach(([, r], i) => {
      const d = document.createElement("i"), w = Math.min(190, r.width), h = w * 1.4; Object.assign(d.style, { left: `${r.left - z.left + r.width / 2 - w / 2}px`, top: `${r.top - z.top + Math.min(r.height, window.innerHeight) / 2 - h / 2}px`, width: `${w}px`, height: `${h}px` }); aire.append(d);
      const a = d.animate([{ transform: "rotateY(90deg)" }, { transform: "none", offset: .25 }, { transform: `translate(${cx - r.left - r.width / 2}px, ${cy - r.top - r.height / 2}px) rotate(${(i % 5) * 7 - 14}deg) scale(.7)`, opacity: 1, offset: .8 }, { transform: `translate(${cx - r.left - r.width / 2}px, ${cy - r.top - r.height / 2}px) scale(.6)`, opacity: 0 }], { duration: 380, delay: i * 9, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "both" }); a.onfinish = a.oncancel = () => d.remove();
    });
  }, [ref, quieto]);
}
/** Medida viva de una caja: [ancho, alto]. */
export function useMedida(ref) {
  const [m, setM] = useState([0, 0]);
  useLayoutEffect(() => { const el = ref.current, mide = () => setM((a) => (a[0] === el.clientWidth && a[1] === el.clientHeight ? a : [el.clientWidth, el.clientHeight])); mide(); const ob = new ResizeObserver(mide); ob.observe(el); return () => ob.disconnect(); }, [ref]);
  return m;
}
/** Cuando un evento recibe un pago: la carta acusa el golpe, y si quedó completo da la vuelta entera. Devuelve cuántos pagos van (para la lluvia de fichas). */
export function useGolpe(e, quieto, carta) {
  const antes = useRef({}), [n, setN] = useState(0);
  useEffect(() => {
    const a = antes.current; antes.current = { id: e?.id, pagado: e?.pagado };
    if (!e || quieto || a.id !== e.id || !(e.pagado > a.pagado)) return;
    setN((x) => x + 1);
    carta.current?.animate(e.falta <= 0 ? [{ transform: "perspective(1500px) rotateY(0) scale(1)" }, { transform: "perspective(1500px) rotateY(200deg) scale(1.08)", offset: .55 }, { transform: "perspective(1500px) rotateY(360deg) scale(1)" }] : [{ transform: "none" }, { transform: "translateY(7px) rotate(-1.2deg) scale(.975)", offset: .3 }, { transform: "translateY(-3px) rotate(.5deg) scale(1.01)", offset: .65 }, { transform: "none" }], e.falta <= 0 ? { duration: 950, easing: "cubic-bezier(.65, 0, .35, 1)" } : { duration: 420, delay: 260, easing: "cubic-bezier(.23, 1, .32, 1)" });
  }, [e, quieto, carta]);
  useEffect(() => { if (!n) return undefined; const x = setTimeout(() => setN(0), 1500); return () => clearTimeout(x); }, [n]);
  return n;
}
