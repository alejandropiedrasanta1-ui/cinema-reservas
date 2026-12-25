// Los dibujos de Viñetas: tramas, líneas de velocidad, figuras de cada evento, retratos de héroe y golpes de efecto.
// Cada figura se pinta dos veces: a línea y a color; el color cubre la parte cobrada.
import { memo } from "react";

const azar = (n) => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); };
// trama de imprenta: puntos que se achican hacia arriba (se usa como máscara)
const puntos = Array.from({ length: 26 }, (_, f) => { const r = (6.4 * (1 - f / 26) ** 0.8).toFixed(2), y = 182 - f * 7; return (f % 2 ? [0, 14] : [7]).map((x) => `<circle cx='${x}' cy='${y}' r='${r}'/>`).join(""); }).join("");
export const TRAMA = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='14' height='182'>${puntos}</svg>`)}")`;
const RAYOS = Array.from({ length: 52 }, (_, i) => { const a = (i + azar(i) * 0.7) / 52 * Math.PI * 2, g = 0.012 + azar(i + 60) * 0.03, r = 27 + azar(i + 120) * 13, p = (q, b) => `${(50 + q * Math.cos(b)).toFixed(1)} ${(50 + q * Math.sin(b)).toFixed(1)}`; return `M${p(84, a - g)}L${p(r, a)}L${p(84, a + g)}Z`; }).join("");
export const Rayos = () => <svg className="vi-rayos" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d={RAYOS} /></svg>;
export const estrella = (n, r1, r2, s = 1) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * Math.PI - Math.PI / 2, r = i % 2 ? r2 * (0.9 + azar(i * s) * 0.2) : r1 * (0.82 + azar(i * s + 7) * 0.18); return `${(100 + r * Math.cos(a)).toFixed(1)},${(100 + r * Math.sin(a)).toFixed(1)}`; }).join(" ");

// ── reparto de la página: cortes inclinados en orden de lectura ──
const entre = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], corre = (p, x, y) => [p[0] + x, p[1] + y];
const caja = (q) => { const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y, puntos: q.map((p) => [p[0] - x, p[1] - y]) }; };
/** Parte una viñeta en dos: a lo ancho (acostada) o a lo alto, con el corte torcido «sesgo» píxeles y «g» de calle. */
const parte2 = ([A, B, C, D], acostada, k, sesgo, g) => {
  const i = sesgo / (acostada ? (B[0] - A[0] + C[0] - D[0]) / 2 : (D[1] - A[1] + C[1] - B[1]) / 2);
  if (acostada) { const p = entre(A, B, k + i), q = entre(D, C, k - i); return [[A, corre(p, -g / 2, 0), corre(q, -g / 2, 0), D], [corre(p, g / 2, 0), B, C, corre(q, g / 2, 0)]]; }
  const p = entre(A, D, k + i), q = entre(B, C, k - i); return [[A, B, corre(q, 0, -g / 2), corre(p, 0, -g / 2)], [corre(p, 0, g / 2), corre(q, 0, g / 2), C, D]];
};
/** pesos -> [{ x, y, w, h, puntos: [[x, y] × 4] }] que llenan W × H; pesa más la que manda. */
export function reparte(pesos, W, H, g = 13) {
  const salida = [];
  const corta = (a, b, q) => {
    if (b - a === 1) { salida[a] = caja(q); return; }
    let t = 0, s = 0, k = a + 1, mejor = 9, parte = 0.5; for (let i = a; i < b; i++) t += pesos[i];
    for (let i = a; i < b - 1; i++) { s += pesos[i]; const d = Math.abs(s / t - 0.5); if (d < mejor) { mejor = d; k = i + 1; parte = s / t; } }
    const [A, B, C, D] = q, an = (B[0] - A[0] + C[0] - D[0]) / 2, al = (D[1] - A[1] + C[1] - B[1]) / 2, acostada = an > al * 1.22, sesgo = (azar(a * 7 + b * 3) > 0.5 ? 1 : -1) * Math.min(24, 0.055 * Math.min(an, al)) * (0.6 + azar(a + b * 11) * 0.4);
    const [x, y] = parte2(q, acostada, Math.min(0.78, Math.max(0.22, parte)), sesgo, g); corta(a, k, x); corta(k, b, y);
  };
  if (pesos.length) corta(0, pesos.length, [[0, 0], [W, 0], [W, H], [0, H]]);
  return salida;
}
/** Rejilla torcida de n viñetas en filas iguales (los meses). */
export function rejilla(n, cols, W, H, g = 13) {
  const filas = Math.ceil(n / cols), salida = []; let resto = [[0, 0], [W, 0], [W, H], [0, H]];
  for (let f = 0; f < filas; f++) { let fila = resto; if (f < filas - 1) [fila, resto] = parte2(resto, false, 1 / (filas - f), (f % 2 ? -1 : 1) * 9, g); for (let c = 0; c < cols; c++) { let celda = fila; if (c < cols - 1) [celda, fila] = parte2(fila, true, 1 / (cols - c), ((c + f) % 2 ? -1 : 1) * 11, g); salida.push(caja(celda)); } }
  return salida;
}
/** Cuánto entra cada borde torcido, para que nada escrito se corte. */
export const margenes = ({ w, h, puntos: [A, B, C, D] }) => { const m = (a, b) => a * 0.65 + b * 0.35, px = (n) => `${Math.max(0, n).toFixed(0)}px`; return { "--ar": px(Math.max(A[1], m(A[1], B[1]))), "--ad": px(Math.max(B[1], m(B[1], A[1]))), "--ab": px(h - Math.min(D[1], m(D[1], C[1]))), "--at": px(h - Math.min(C[1], D[1])), "--izt": px(Math.max(A[0], m(A[0], D[0]))), "--izb": px(Math.max(D[0], m(D[0], A[0]))), "--det": px(w - Math.min(B[0], m(B[0], C[0]))) }; };
export const recorte = (pts, dx = 0, dy = 0) => `polygon(${pts.map(([x, y]) => `${(x + dx).toFixed(1)}px ${(y + dy).toFixed(1)}px`).join(", ")})`;
export const Marco = ({ v }) => <svg className="vi-marco" viewBox={`0 0 ${v.w} ${v.h}`} aria-hidden="true"><path pathLength="1" d={`M${v.puntos.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L")}Z`} /></svg>;

// ── figuras (lienzo de 220 × 280, apoyadas abajo). f1 f2 f3 = tintas; k = negro; w = papel; d = destello ──
const P = (c, d) => <path className={c} d={d} pathLength="1" />, O = (c, x, y, r, r2) => <ellipse className={c} cx={x} cy={y} rx={r} ry={r2 || r} pathLength="1" />;
const cara = (x, y, r) => <>{O("w", x, y, r)}<path className="n" d={`M${x - r * 0.42} ${y + r * 0.34}q${r * 0.42} ${r * 0.42} ${r * 0.84} 0`} pathLength="1" />{O("k", x - r * 0.38, y - r * 0.04, r * 0.07, r * 0.13)}{O("k", x + r * 0.38, y - r * 0.04, r * 0.07, r * 0.13)}</>;
const chispa = (x, y, r) => P("d", `M${x} ${y - r}l${r * 0.26} ${r * 0.74} ${r * 0.74} ${r * 0.26}-${r * 0.74} ${r * 0.26}-${r * 0.26} ${r * 0.74}-${r * 0.26}-${r * 0.74}-${r * 0.74}-${r * 0.26} ${r * 0.74}-${r * 0.26}Z`);
const FIGURAS = {
  boda: <>{P("f2", "M88 16a27 27 0 1 0 .1 0ZM88 26a17 17 0 1 1-.1 0Z")}{P("f2", "M126 16a27 27 0 1 0 .1 0ZM126 26a17 17 0 1 1-.1 0Z")}{P("w", "M126 4l9 8-9 11-9-11Z")}{chispa(163, 22, 13)}{chispa(50, 30, 9)}
    {P("f2", "M142 98C174 98 190 146 208 246 192 242 178 224 168 204L156 152Z")}{P("k", "M42 280 46 184Q50 160 74 158T102 184L110 280Z")}{P("w", "M62 160 74 196 86 160Z")}{P("f1", "M74 164l-11-6v13l11-6 11 6v-13Z")}{cara(74, 126, 23)}{P("k", "M50 126C48 98 66 96 78 100 94 98 99 110 98 126 92 114 78 112 66 114 58 116 54 120 50 126Z")}
    {P("w", "M126 162Q142 152 158 162L155 194C184 216 204 250 208 280H88C94 250 112 216 129 194Z")}{P("n", "M108 262C126 250 160 250 190 264M118 232C134 224 156 224 174 236")}{cara(142, 134, 21)}{P("k", "M120 138C116 108 138 104 146 108 164 108 168 126 163 140 160 126 150 120 138 121 128 122 123 128 120 138Z")}{P("f2", "M104 204l-8 26 16-4 12 8 0-26Z")}{O("f1", 104, 194, 12)}{O("f1", 120, 190, 12)}{O("f1", 113, 205, 12)}</>,
  quince: <>{P("f2", "M66 66 56 22 86 44 110 8 134 44 164 22 154 66Z")}{P("f2", "M64 66H156V78H64Z")}{O("f1", 56, 20, 6)}{O("f1", 110, 9, 7)}{O("f1", 164, 20, 6)}{O("w", 110, 52, 8)}{chispa(188, 48, 13)}{chispa(30, 58, 10)}
    {P("brazo", "M96 152C72 160 58 146 46 124")}{P("brazo", "M124 152C150 160 164 146 174 124")}{P("f1", "M98 190H122C172 200 206 238 214 280H6C14 238 48 200 98 190Z")}{P("w", "M30 246Q46 232 62 246T94 246 126 246 158 246 190 246L200 262Q184 274 168 262T136 262 104 262 72 262 40 262L22 262Z")}{P("n", "M98 190C84 206 74 222 70 238M122 190C136 206 146 222 150 238M110 190V236")}{P("f1", "M92 150Q110 162 128 150L122 192H98Z")}{P("k", "M84 122C80 88 140 88 136 122 142 140 134 152 128 152H92C86 152 78 140 84 122Z")}{cara(110, 124, 21)}{P("k", "M88 122C90 100 128 98 132 122 122 112 100 112 88 122Z")}</>,
  corporativo: <>{P("w", "M14 14H206V118H14Z")}{P("f1", "M34 104V74H58V104Z")}{P("f2", "M66 104V56H90V104Z")}{P("f1", "M98 104V38H122V104Z")}{P("n", "M134 90 158 62 172 72 194 34M194 34l-14 3M194 34l1 14")}
    {P("k", "M58 224C58 186 80 172 110 172S162 186 162 224Z")}{P("w", "M96 174 110 204 124 174Z")}{P("f1", "M106 182h8l4 26-8 10-8-10Z")}{cara(110, 146, 24)}{P("k", "M85 146C82 114 104 112 116 116 134 114 138 130 135 146 130 134 118 130 106 132 96 134 90 138 85 146Z")}{P("f2", "M44 218H176L170 236H50Z")}{P("f2", "M56 236H164L156 280H64Z")}{chispa(110, 258, 15)}{P("n", "M134 218 146 190")}{O("k", 149, 183, 8, 11)}{P("n", "M166 172q8 10 2 22M180 164q14 18 4 38")}</>,
  fiesta: <>{P("n", "M58 122C66 160 96 180 108 226M160 116C152 156 122 176 112 226M110 170V226")}{O("f1", 56, 72, 38, 46)}{P("f1", "M56 118l-7 10h14Z")}{O("f2", 162, 64, 40, 48)}{P("f2", "M162 112l-7 10h14Z")}{O("w", 110, 118, 37, 45)}{P("w", "M110 163l-7 10h14Z")}{P("n", "M36 56q4-14 14-18M140 46q5-14 16-17M90 102q5-14 14-16")}
    {P("f1", "M70 232H150V280H70Z")}{P("f2", "M62 220H158V238H62Z")}{P("w", "M102 220H118V280H102Z")}{P("w", "M110 220C90 196 78 204 84 212 88 218 100 220 110 220 120 220 132 218 136 212 142 204 130 196 110 220Z")}{P("f2", "M18 164l14 6-6 12ZM196 150l-14 8 10 10ZM30 232l12-6 2 14Z")}{P("f1", "M190 206l12 8-12 8ZM12 208l10-2 2 10-10 2ZM196 250l10 4-6 9Z")}{chispa(20, 130, 11)}{chispa(202, 128, 10)}</>,
  otro: <>{P("n", "M96 226 58 280M124 226 162 280M110 226V280")}{P("f2", "M72 100 86 72H134L148 100Z")}{P("f1", "M22 100H198Q208 100 208 110V218Q208 228 198 228H22Q12 228 12 218V110Q12 100 22 100Z")}{P("w", "M12 124H208V146H12Z")}{P("k", "M30 88h26v12H30Z")}{O("w", 110, 164, 52)}{O("f2", 110, 164, 38)}{O("k", 110, 164, 20)}{O("w", 100, 153, 8, 6)}{O("d", 184, 136, 5)}{P("d", "M176 14l8 24 24-8-16 20 20 14-25 1 4 25-16-20-16 20 3-25-25 0 20-15-16-19 24 6Z")}</>,
};
export const claseDe = (tipo) => (/boda|wedding/i.test(tipo) ? "boda" : /quince|xv|sweet/i.test(tipo) ? "quince" : /corporat|confer|empres/i.test(tipo) ? "corporativo" : /fiesta|party|social|cumple/i.test(tipo) ? "fiesta" : "otro");
/** Una escena a línea y a color. parte = cuánto color tiene; rapido = líneas de velocidad; lado = dónde se para la figura. */
export const Dibujo = memo(function Dibujo({ tipo, parte, w, h, rapido, lado = "xMid", grueso = 4 }) {
  const c = claseDe(tipo), capa = <>{rapido && <Rayos />}<svg className="vi-figura" viewBox="-8 -4 236 284" preserveAspectRatio={`${lado}YMax meet`} style={{ "--g": grueso / Math.min(w / 236, h / 284) }}>{FIGURAS[c]}</svg></>;
  return <span className={`vi-dibujo vi-t-${c}`} style={{ "--v": Math.min(1, parte) }} aria-hidden="true"><span className="vi-linea">{capa}</span><span className="vi-tinta"><i className="vi-puntos" />{capa}</span></span>;
});

// ── héroes: silueta con capa y su inicial en el pecho ──
const PELOS = ["M66 78C62 34 138 34 134 78 128 60 112 58 98 60 82 60 72 66 66 78Z", "M66 84C54 28 146 28 134 84 140 104 136 116 128 118L126 72C108 56 90 58 74 72L72 118C62 114 60 104 66 84Z", "M62 70C62 32 138 32 138 70L150 74H62Z", "M66 78C58 60 70 44 82 48 84 34 104 34 108 44 124 34 140 52 134 78 124 62 78 62 66 78Z"];
export function Heroe({ nombre, id = "", foto, chico }) {
  const s = [...String(id || nombre)].reduce((a, c) => a + c.charCodeAt(0), 0);
  return <span className="vi-heroe" data-chico={chico || undefined} aria-hidden="true"><i className="vi-puntos" />{foto ? <img src={foto} alt="" /> : <svg viewBox="0 0 200 210" preserveAspectRatio="xMidYMax meet" style={{ "--g": chico ? 7 : 3.6 }}>
    {P("capa", "M58 128C22 150 8 184 2 214H198C192 184 178 150 142 128L100 152Z")}{P("traje", "M44 214C44 160 62 138 100 138S156 160 156 214Z")}{P("w", "M88 112H112V140Q100 150 88 140Z")}{O("w", 100, 80, 34, 38)}{P("traje", "M65 74H135L130 96Q114 100 102 88H98Q86 100 70 96Z")}{O("w", 83, 84, 8, 5)}{O("w", 117, 84, 8, 5)}{P("n", "M88 104q12 9 24 0")}{P("k", PELOS[s % 4])}{P("emblema", "M66 156H134L128 186 100 208 72 186Z")}<text x="100" y="191" textAnchor="middle">{nombre.trim().slice(0, 1).toUpperCase()}</text></svg>}</span>;
}
/** El que sube por la torre de las metas. */
export const Trepador = () => <svg className="vi-trepador" viewBox="0 0 120 130" style={{ "--g": 4 }} aria-hidden="true">{P("capa", "M50 46C28 60 6 78 2 118 20 104 34 110 44 96L66 88Z")}{P("traje", "M46 44Q62 34 76 46L74 88 88 112 78 120 58 96 44 122 32 116 46 84Z")}{P("traje", "M72 48 98 18 108 26 82 62Z")}{P("traje", "M50 50 82 66 104 56 108 66 82 80 48 66Z")}{O("w", 62, 26, 16, 17)}{P("k", "M45 26C44 4 78 4 79 24 70 14 56 16 45 26Z")}{P("traje", "M48 24H79L76 32H52Z")}</svg>;
/** Estallido con letras: ¡CLIN! al cobrar, ¡PAGADO! al completar. */
export function Golpe({ texto, grande, fijo }) {
  return <span className="vi-golpe" data-grande={grande || undefined} data-fijo={fijo || undefined} aria-hidden="true">{grande && !fijo && <Rayos />}<span><svg viewBox="0 0 200 200" preserveAspectRatio="none"><polygon className="vi-g1" points={estrella(15, 100, 68, 3)} /><polygon className="vi-g2" points={estrella(15, 88, 60, 3)} /></svg><b>{texto}</b></span></span>;
}
