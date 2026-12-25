// Cuentas de la maqueta: dónde cae cada losa, cuánto mide cada torre y desde dónde se mira.
// Unidades del mundo: x a la derecha, y hacia el frente, z hacia arriba.
export const PASO = 118, LOSA = 104, TORRE = 60, ALTO = 300;
export const PASO_G = 150, LOSA_G = 134, TORRE_G = 84;           // tableros de losa grande (metas y equipo)
const RAD = Math.PI / 180, entre = (v, a, b) => Math.min(b, Math.max(a, v));

/** Alto y partes [cobrado, por cobrar] de una torre. Lo pequeño junto a algo enorme también se ve; sin precio o sin ventas, una placa vacía. */
export function partes(total, pagado, max) {
  if (!(total > 0) && !(pagado > 0)) return [0, 12];
  const h = total > 0 && max > 0 ? Math.max(30, (total / max) * ALTO) : 12;
  if (!(total > pagado)) return [h, 0];
  if (!(pagado > 0)) return [0, h];
  const s = entre((h * pagado) / total, 9, h - 9);
  return [s, h - s];
}

/** Sitio (esquina) y ancho de las torres de una losa: una grande, o hasta cuatro pequeñas con la más alta atrás (dos: lado a lado). */
const HUECOS = [[18, -21], [-18, -21], [18, 17], [-18, 17]];
export const sitio = (n, i) => (n === 1 ? [-TORRE / 2 + 15, -TORRE / 2 + 15, TORRE] : [...HUECOS[n === 2 ? i + 1 : i], 32]);

/** Medida del diseño (1600 x 900) llevada a la ventana; la misma cuenta que --u en maqueta.css. */
export const unidad = (w, h) => entre(Math.min(w / 1600, h / 900), 0.68, 1.6);

export const LIMITES = { rx: [46, 70], rz: [-64, -22] };        // fuera de aquí se verían las caras que no se dibujan
export const gira = (cam, giro) => ({ ...cam, rx: cam.rx + giro.x, rz: cam.rz + giro.z });
export const cssCamara = (c) => `translate3d(${c.ax}px, ${c.ay}px, 0) scale3d(${c.s}, ${c.s}, ${c.s}) rotateX(${c.rx}deg) rotateZ(${c.rz}deg) translate3d(${c.x}px, ${c.y}px, ${c.z}px)`;

function proyecta(c, lente, [px, py, pz]) {
  const x = px + c.x, y = py + c.y, z = (pz + c.z) * c.s, cz = Math.cos(c.rz * RAD), sz = Math.sin(c.rz * RAD), cx = Math.cos(c.rx * RAD), sx = Math.sin(c.rx * RAD);
  const X = c.ax + (x * cz - y * sz) * c.s, Y = (x * sz + y * cz) * c.s;
  return enPantalla(lente, X, c.ay + Y * cx - z * sx, Y * sx + z * cx);
}
/** Punto ya girado -> dónde se ve, con la perspectiva de la lente { p, ox, oy }. */
export const enPantalla = ({ p, ox, oy }, x, y, z) => { const k = p / Math.max(p * 0.2, p - z); return [ox + (x - ox) * k, oy + (y - oy) * k]; };

/** Cámara que mira a «centro» y deja «puntos» dentro de «caja» [x0, y0, x1, y1], lo más grande que quepa. Si sobra
 *  sitio, «apoyo» [0..1, 0..1] dice hacia dónde se arrima. */
export function encuadra({ puntos, centro, rx, rz, tope, apoyo: [px, py] = [0.5, 0.5] }, [x0, y0, x1, y1], lente) {
  const c = { rx, rz, s: 1, ax: (x0 + x1) / 2, ay: (y0 + y1) / 2, x: -centro[0], y: -centro[1], z: -centro[2] };
  const mide = () => { let a = Infinity, b = Infinity, d = -Infinity, e = -Infinity; for (const q of puntos) { const [x, y] = proyecta(c, lente, q); a = Math.min(a, x); b = Math.min(b, y); d = Math.max(d, x); e = Math.max(e, y); } return [a, b, d, e]; };
  const cabe = (s) => {
    c.s = s;
    for (let i = 0; i < 4; i++) { const m = mide(); c.ax += x0 - m[0] + (x1 - x0 - m[2] + m[0]) * px; c.ay += y0 - m[1] + (y1 - y0 - m[3] + m[1]) * py; }
    const m = mide(); return m[2] - m[0] <= x1 - x0 + 1 && m[3] - m[1] <= y1 - y0 + 1;
  };
  if (cabe(tope)) return c;
  let bajo = 0.05, alto = tope;
  for (let i = 0; i < 14; i++) { const m = (bajo + alto) / 2; if (cabe(m)) bajo = m; else alto = m; }
  cabe(bajo);
  return c;
}

/** Esquinas de un rectángulo centrado en (x, y) a la altura z. */
export const esquinas = (x, y, w, h, z = 0) => [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z], [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]];
