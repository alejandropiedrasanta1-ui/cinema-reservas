// El cielo grabado de Órbita: un solo lienzo para todas las pantallas, con una cámara que viaja entre ellas.
// Hoy es el sol; la distancia son los días que faltan, el tamaño el precio y la luz lo cobrado.
import piel from "./piel";

const TAU = Math.PI * 2, lim = (v) => Math.min(1, Math.max(0, v)), mezcla = (a, b, p) => a + (b - a) * p;
const mueve = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2), entra = (p) => 1 - (1 - p) ** 4;
export const colores = (oscuro) => ({ ...piel, ...(oscuro ? piel.oscuro : {}), oscuro });

// ── un astro: la parte cobrada encendida, la otra rayada a buril según el tipo de evento ──
function trama(c, r, tipo) {
  const s = 3 + r * 0.022, linea = (y0, f) => { for (let x = -r; x <= r; x += r / 9) c[x === -r ? "moveTo" : "lineTo"](x, y0 + f(x)); };
  c.beginPath();
  if (/quince|xv|sweet/i.test(tipo)) for (let i = 1, n = (r / s) ** 2 * 1.5; i < n; i++) { const a = i * 2.39996, q = r * Math.sqrt(i / n), x = q * Math.cos(a), y = q * Math.sin(a), g = s * 0.2; c.moveTo(x + g, y); c.arc(x, y, g, 0, TAU); }
  else if (/corporat|confer/i.test(tipo)) { for (let y = -r; y < r; y += s * 1.5) { c.moveTo(-r, y); c.lineTo(r, y); } for (let k = -4; k <= 4; k++) { c.moveTo(0, -r); c.ellipse(0, 0, Math.abs(r * Math.sin(k * 0.36)), r, 0, -Math.PI / 2, Math.PI / 2, k < 0); } }
  else if (/fiesta|party|social/i.test(tipo)) for (let y = -r * 1.1; y < r * 1.1; y += s) linea(y, (x) => Math.sin(x / r * 5) * r * 0.09);
  else if (/boda|wedding/i.test(tipo)) for (let y = -r * 1.3; y < r; y += s) { c.moveTo(-r, y); c.quadraticCurveTo(0, y + r * 0.5, r, y); }
  else for (let y = -r * 1.5; y < r * 1.5; y += s) { c.moveTo(-r, y - r * 0.6); c.lineTo(r, y + r * 0.6); }
  c.stroke();
}
export function astro(c, x, y, r, { parte, rumbo = -0.4, tipo = "", aro = 0, plano, col, alfa = 1, brillo = 0 }) {
  if (r < 1 || alfa <= 0.01) return;
  const fino = r > 70 ? 1.2 : 0.9, anillo = (a, b) => { if (aro > 0 && plano) { if (a) return; c.beginPath(); c.arc(0, 0, r * 1.09, -Math.PI / 2, -Math.PI / 2 + TAU * aro); c.lineWidth = r * 0.032; c.strokeStyle = col.sol; c.stroke(); c.beginPath(); c.arc(0, 0, r * 1.13, -Math.PI / 2, -Math.PI / 2 + TAU * aro); c.lineWidth = fino; c.stroke(); } else if (aro > 0) { c.beginPath(); c.ellipse(0, 0, r * 1.62, r * 0.46, -0.32, a, a + (b - a) * aro); c.lineWidth = Math.max(1.6, r * 0.05); c.strokeStyle = col.sol; c.stroke(); if (r > 26) { c.beginPath(); c.ellipse(0, 0, r * 1.78, r * 0.52, -0.32, a, a + (b - a) * aro); c.lineWidth = fino; c.stroke(); } } };
  c.save(); c.translate(x, y); c.globalAlpha = alfa; anillo(Math.PI, TAU);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = col.fondo; c.fill();
  c.save(); c.clip(); c.strokeStyle = col.tinta; c.lineWidth = fino; c.globalAlpha = alfa * 0.6; trama(c, r, tipo);
  c.rotate(rumbo); c.globalAlpha = alfa * 0.75;                              // la sombra se espesa en el borde contrario a la luz
  for (let i = 1, s = 2 + r * 0.02; i < 7 && i * s < r; i++) { c.beginPath(); c.arc(0, 0, r - i * s * 0.62, Math.PI - 1.35 + i * 0.16, Math.PI + 1.35 - i * 0.16); c.stroke(); }
  if (parte > 0) {
    c.globalAlpha = alfa; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.ellipse(0, 0, Math.abs(r * (1 - 2 * parte)), r, 0, Math.PI / 2, -Math.PI / 2, parte < 0.5); c.closePath(); c.fillStyle = col.sol; c.fill();
    c.clip(); c.rotate(-rumbo); c.strokeStyle = col.fondo; c.globalAlpha = alfa * (col.oscuro ? 0.5 : 0.42); trama(c, r, tipo);
    if (brillo > 0) { c.globalAlpha = alfa * brillo * 0.5; c.fillStyle = "#fff"; c.fillRect(-r, -r, 2 * r, 2 * r); }
  }
  c.restore(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = r > 70 ? 2 : 1.3; c.strokeStyle = col.tinta; c.stroke();
  anillo(0, Math.PI); c.restore();
}
function sol(c, x, y, r, col, [grande, chico] = [], giro = 0) {
  c.save(); c.translate(x, y); c.fillStyle = c.strokeStyle = col.sol; c.lineWidth = Math.max(1, r * 0.022); c.lineJoin = "round";
  for (let i = 0; i < 32; i++) { c.save(); c.rotate(i * TAU / 32 + giro); c.beginPath(); if (i % 2) { c.moveTo(r * 1.1, 0); c.bezierCurveTo(r * 1.2, r * 0.07, r * 1.3, -r * 0.07, r * 1.42, 0); c.stroke(); } else { c.moveTo(r * 1.1, -r * 0.075); c.lineTo(r * (i % 4 ? 1.5 : 1.78), 0); c.lineTo(r * 1.1, r * 0.075); c.closePath(); if (i % 4) c.stroke(); else c.fill(); } c.restore(); }
  c.beginPath(); c.arc(0, 0, r * 1.05, 0, TAU); c.stroke(); c.beginPath(); c.arc(0, 0, r * 0.97, 0, TAU); c.fill();
  if (grande) { c.fillStyle = col.solTinta; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `300 ${r * (grande.length > 3 ? 0.62 : 0.94)}px ${piel.letra}`; c.fillText(grande, 0, chico ? -r * 0.12 : r * 0.05); if (chico) { c.font = `600 ${Math.max(15, r * 0.3)}px ${piel.letra}`; c.fillText(chico, 0, r * 0.52); } }
  c.restore();
}

// ── dónde va cada planeta: el anillo lo fijan los días; el ángulo se busca hasta que nadie choque ──
/** { sol, anillos, marcas, planetas } de un mes. di y df: días que faltan para el primero y el último del mes. */
export function sistema({ eventos, W, H, di, df, ancho, letreros }) {
  const rs = Math.min(84, Math.max(44, H * 0.074)), r0 = rs * 1.5 + 14, actual = di <= 0 && df >= 0, atras = df < 0, y = H * 0.53;
  const maxF = Math.max(df, 7, ...eventos.map((e) => e.dias)), maxP = Math.max(-di, 5, ...eventos.map((e) => -e.dias));
  const np = eventos.filter((e) => e.dias < 0).length, x = W * (atras ? 0.86 : actual ? (np ? 0.26 + 0.27 * np / (eventos.length + 3) : 0.2) : 0.14), RF = W - x - Math.min(130, W * 0.08), RP = x - 56;
  // los meses lejanos: el camino hasta ellos se encoge y el mes se abre
  const lejos = (d, a, b, R) => { const r1 = r0 + 90; return d <= a ? mezcla(r0, r1, d / a) : r1 + (R - r1) * (d - a) / Math.max(1, b - a); };
  const aF = (d) => (actual || atras ? r0 + (RF - r0) * (d / maxF) ** 0.8 : lejos(d, di, df, RF)), aP = (d) => (atras ? lejos(d, -df, -di, RP) : r0 + (RP - r0) * (d / maxP) ** 0.8);
  const kb = atras || !actual ? 0.66 : 0.6, base = atras ? aP : aF, b = (d) => r0 * 0.96 + (base(d) - r0) * kb;      // las de cerca casi redondas, las de lejos alargadas
  const s0 = actual ? 1 : Math.max(1, Math.floor((atras ? -df : di) / 7)), anillos = Array.from({ length: 14 }, (_, i) => { const d = (s0 + i) * 7; return { f: atras ? b(d) : aF(d), p: aP(d), b: b(d), semana: s0 + i, ve: d <= (atras ? maxP : maxF) + 6 }; });
  const [d0, d1] = actual ? [1, maxF] : atras ? [-df, -di] : [di, df], paso = (base(d1) - base(d0)) / Math.max(1, d1 - d0) > 25 ? 1 : 2;
  const marcas = Array.from({ length: d1 - d0 + 1 }, (_, i) => ({ dias: atras ? -(d0 + i) : d0 + i, x: (atras ? -1 : 1) * base(d0 + i), texto: i % paso === 0 }));
  // choques
  const mayor = Math.max(1, ...eventos.map((e) => e.total)), tope = Math.max(17, Math.min(38, H * 0.046) - eventos.length * 0.55), cajas = letreros.map((l) => ({ ...l })), pega = (p, q, m = 0) => p[0] < q[2] + m && p[2] > q[0] - m && p[1] < q[3] + m && p[3] > q[1] - m;
  const puestos = [], textos = [], fijas = [...cajas.map((l) => [l.x, l.y, l.x + l.w, l.y + l.h]), [x - rs, y - rs, x + rs, y + rs]], eje = atras ? [40, y - 6, x, y + 24] : [x, y - 6, W, y + 24];
  const reparto = [0.42, -0.5, 0.74, -0.24, -0.8, 0.3, -0.62, 0.58, -0.38, 0.86, -0.92, 0.2], planetas = [];
  const letrero = (px, py, m, s, an, lado) => (lado === "der" ? [px + s, py - 20, px + s + an, py + 20] : lado === "izq" ? [px - s - an, py - 20, px - s, py + 20] : [px - an / 2, py + m - 4, px + an / 2, py + m + 36]);
  const libre = (t) => t[0] > 6 && t[2] < W - 6 && t[1] > 6 && t[3] < H - 6 && !pega(t, eje) && ![...puestos, ...textos, ...fijas].some((q) => pega(t, q));
  [...eventos].sort((p, q) => Math.abs(p.dias) - Math.abs(q.dias)).forEach((e, i) => {
    const izq = e.dias < 0, d = Math.abs(e.dias), a = izq ? aP(d) : aF(d), bb = b(d), r = Math.max(9, tope * (0.36 + 0.64 * Math.sqrt(e.total / mayor))), m = Math.max(22, r + 6), s = e.parte >= 1 ? Math.max(m, r * 1.66 + 3) : m, tMax = Math.asin(Math.min(0.985, (H * 0.47 - 40) / bb)), an = ancho(e);
    let mejor = null;
    for (let j = 0; j < 90; j++) {
      const th = Math.max(-tMax, Math.min(tMax, reparto[i % 12] * tMax + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * tMax / 36)), px = x + (izq ? -1 : 1) * a * Math.cos(th), py = y + bb * Math.sin(th), caja = [px - m, py - m, px + m, py + m];
      const choca = puestos.filter((q) => pega(caja, q, 5)).length * 60 + fijas.filter((q) => pega(caja, q)).length * 40 + textos.filter((q) => pega(caja, q)).length * 9 + (pega(caja, eje) ? 6 : 0) + (px < m + 6 || px > W - m - 6 || py < m + 6 || py > H - m - 6 ? 50 : 0), t = letrero(px, py, m, s, an, "der"), nota = choca + (libre(t) ? 0 : 4) + j * 0.05;
      if (!mejor || nota < mejor.nota) mejor = { nota, th, px, py, caja, t };
    }
    puestos.push(mejor.caja); textos.push(mejor.t);
    planetas.push({ id: e.id, a: izq ? -a : a, b: bb, th: mejor.th, r, s: s - m, lugar: [mejor.px, mejor.py, m, s, an], parte: e.parte, tipo: e.tipo, lunas: e.equipo.map((p) => p.pagado), tenue: e.pasado });
  });
  // con todos en su sitio, cada nombre busca un lado libre; si no hay, sale al pasar el ratón
  textos.length = 0; for (const p of planetas) { p.lado = ["der", "izq", "aba"].find((l) => libre(letrero(...p.lugar, l))) || ""; if (p.lado) textos.push(letrero(...p.lugar, p.lado)); delete p.lugar; }
  return { sol: [x, y], rs, anillos, marcas, planetas, actual, atras };
}
/** Anillos redondos alrededor del sol para las pantallas que no son la agenda. */
export const aros = (paso, n = 14, desde = paso) => Array.from({ length: n }, (_, i) => { const r = desde + i * paso; return { f: r, p: r, b: r, ve: true }; });

// ── el motor ──
const azar = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const ESTRELLAS = Array.from({ length: 170 }, (_, i) => [azar(i) - 0.5, azar(i + 500) - 0.5, azar(i + 900)]);
export function crearCielo() {
  let F = null, P = null, W = 0, H = 0, D = 1, col = colores(false), quieto = false, rueda = 0, previo = 0, reloj = 0, pausa = false, sucio = true, esc = null, viaje = null, anillos = [], idos = [], gig = null, planetas = new Map(), origen = null;
  const cam = { x: 0, y: 0, z: 1, g: 0, rs: 40, eje: 0, pl: 0, an: 1 }, botones = new Map();
  const pone = (o, parte, t) => { if (o.meta === undefined || quieto) Object.assign(o, { de: parte, meta: parte, parte, tp: -1e9 }); else if (parte !== o.meta) Object.assign(o, { de: o.parte, meta: parte, tp: t }); };
  const crece = (o, t) => { o.parte = mezcla(o.de, o.meta, mueve(lim((t - o.tp - 300) / 750))); o.aro = o.meta >= 1 ? entra(lim((t - o.tp - 1000) / 700)) : 0; return t < o.tp + 1800; };
  const aPantalla = (x, y) => { const s = Math.sin(cam.g), c = Math.cos(cam.g); return [cam.x + (x * c - y * s) * cam.z, cam.y + (x * s + y * c) * cam.z]; };
  const orbita = (c, a) => { const g = cam.g, z = cam.z; c.ellipse(cam.x, cam.y, a.f * z, a.b * z, g, -Math.PI / 2, Math.PI / 2); c.ellipse(cam.x, cam.y, a.p * z, a.b * z, g, Math.PI / 2, Math.PI * 1.5); };

  function fondo() {
    const c = F; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); c.strokeStyle = c.fillStyle = col.tinta; c.lineWidth = 1;
    const L = Math.hypot(W, H) * 1.3, e = cam.z ** 0.12, sg = Math.sin(cam.g * 0.5), cg = Math.cos(cam.g * 0.5);
    c.globalAlpha = 0.13; c.beginPath(); for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + cam.g, q = cam.rs * 1.9; c.moveTo(cam.x + q * Math.cos(a), cam.y + q * Math.sin(a)); c.lineTo(cam.x + 3000 * Math.cos(a), cam.y + 3000 * Math.sin(a)); } c.stroke();
    c.globalAlpha = 0.5; c.beginPath();
    for (const [u, v, k] of ESTRELLAS) { const x = W / 2 + (u * cg - v * sg) * L * e + (cam.x - W / 2) * 0.06, y = H / 2 + (u * sg + v * cg) * L * e + (cam.y - H / 2) * 0.06, r = k > 0.93 ? 6 : k > 0.7 ? 2.6 : 1; if (cam.eje > 0.5 && Math.abs(y - cam.y - 8) < 22) continue; if (r === 1) { c.moveTo(x + 1, y); c.arc(x, y, 0.8, 0, TAU); } else for (let q = 0; q < (r > 3 ? 4 : 2); q++) { const a = q * Math.PI / (r > 3 ? 4 : 2), l = q % 2 && r > 3 ? r * 0.5 : r; c.moveTo(x - l * Math.cos(a), y - l * Math.sin(a)); c.lineTo(x + l * Math.cos(a), y + l * Math.sin(a)); } } c.stroke();
    // anillos punteados con marcas de grados
    c.globalAlpha = 0.55 * cam.an; anillos.forEach((a, i) => { if (a.b * cam.z < cam.rs * 1.2) return; c.beginPath(); orbita(c, a); c.setLineDash(a.fuerte ? [] : i % 2 ? [1, 4] : [5, 4]); c.lineWidth = a.fuerte ? 1.3 : 1; c.stroke(); }); c.setLineDash([]); c.lineWidth = 1; c.globalAlpha = 0.6 * cam.an; c.beginPath();
    for (const a of anillos) if (a.b * cam.z > cam.rs * 1.2) for (let k = 0; k < 144; k++) { const th = k * TAU / 144, co = Math.cos(th), s = Math.sin(th), r = co > 0 ? a.f : a.p, [x, y] = aPantalla(r * co, a.b * s); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; const n = (k % 12 ? 3 : 8) / Math.hypot(co / r, s / a.b), nx = n * co / r, ny = n * s / a.b, q = Math.cos(cam.g), w = Math.sin(cam.g); c.moveTo(x, y); c.lineTo(x + nx * q - ny * w, y + nx * w + ny * q); } c.stroke();
    // de cerca, la órbita del elegido con su graduación fina
    if (esc?.camino && cam.eje < 0.98) { const o = esc.camino, q = o.a < 0 ? -1 : 1; c.globalAlpha = 1 - cam.eje; c.beginPath(); for (let k = -160; k <= 160; k++) { const th = o.th + k * 0.004, [x, y] = aPantalla(o.a * Math.cos(th), o.b * Math.sin(th)); c[k === -160 ? "moveTo" : "lineTo"](x, y); } for (let k = -160; k <= 160; k++) { const th = o.th + k * 0.004, co = Math.cos(th), sn = Math.sin(th), [x, y] = aPantalla(o.a * co, o.b * sn), n = (k % 10 ? 7 : 18) / Math.hypot(co / Math.abs(o.a), sn / o.b); c.moveTo(x, y); c.lineTo(x + q * n * co / Math.abs(o.a), y + n * sn / o.b); } c.stroke(); }
    if (cam.eje > 0.02 && esc?.marcas) {
      c.globalAlpha = cam.eje; c.font = `500 14px ${piel.letra}`; c.textAlign = "center"; c.textBaseline = "middle";
      const m = esc.marcas, u = m[m.length - 1]; if (u) { const [x0, y0] = aPantalla((u.x < 0 ? -1 : 1) * cam.rs * 1.9, 0), [x1, y1] = aPantalla(u.x * 1.6, 0); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); for (const q of m) { const [x, y] = aPantalla(q.x, 0), l = q.lunes ? 9 : 5; c.moveTo(x, y - l); c.lineTo(x, y + l); } c.stroke(); for (const q of m) if (q.texto) { const [x, y] = aPantalla(q.x, 0); c.fillText(q.texto, x, y + 17); } }
      if (esc.actual) { c.globalAlpha = 0.5 * cam.eje; c.beginPath(); c.moveTo(cam.x, 0); c.lineTo(cam.x, H); for (let y = cam.y % 12; y < H; y += 12) { c.moveTo(cam.x - 3, y); c.lineTo(cam.x + 3, y); } c.stroke(); }
      c.globalAlpha = cam.eje; for (const a of anillos) if (a.texto && a.ve) { const s = Math.min(1, (H - 26 - esc.sol[1]) / a.b), [x, y] = aPantalla((a.p > 0 && esc.atras ? -a.p : a.f) * Math.sqrt(1 - s * s), a.b * s), an = c.measureText(a.texto).width / 2 + 7; if (y > H - 8 || (x < 440 && y > H - 120)) continue; c.fillStyle = col.fondo; c.fillRect(x - an, y - 10, an * 2, 20); c.fillStyle = col.tinta; c.fillText(a.texto, x, y + 1); }
    }
    c.globalAlpha = 1; if (cam.rs > 2) sol(c, cam.x, cam.y, cam.rs, col, esc?.letrero, cam.g);
  }
  function rayo(c, x, y, r, t) {                                            // la luz del cobro viaja del sol al planeta
    const k = lim(t / 520), f = 1 - lim((t - 700) / 400); if (f <= 0) return; const a = Math.atan2(y - cam.y, x - cam.x), l = Math.hypot(x - cam.x, y - cam.y) - r, s = cam.rs * 1.2; if (l <= s) return;
    c.save(); c.translate(cam.x, cam.y); c.rotate(a); c.strokeStyle = col.sol; c.globalAlpha = f; c.lineWidth = r > 70 ? 2 : 1.4; const n = r > 70 ? 11 : 4, de = Math.max(s, l - 1100); c.beginPath(); for (let i = -n; i <= n; i++) { const y0 = i / n * cam.rs * 0.6, y1 = i / n * r * 0.94, x1 = l + r - Math.sqrt(r * r - y1 * y1), q = entra(k); c.moveTo(de, y0); c.lineTo(mezcla(de, x1, q), mezcla(y0, y1, q)); } c.stroke(); c.restore();
  }
  const estallido = (c, x, y, r, t) => { const k = lim(t / 700); if (k <= 0 || k >= 1) return; c.save(); c.translate(x, y); c.strokeStyle = col.sol; c.globalAlpha = 1 - k; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 36; i++) { const a = i * TAU / 36, q = r * (1.15 + entra(k) * 0.9), l = r * (i % 3 ? 0.12 : 0.26); c.moveTo(q * Math.cos(a), q * Math.sin(a)); c.lineTo((q + l) * Math.cos(a), (q + l) * Math.sin(a)); } c.stroke(); c.restore(); };
  function pinta(c, p, t, x, y, r, alfa) {
    const dt = t - p.tp, sube = p.meta > p.de; if (sube) rayo(c, x, y, r, dt);
    astro(c, x, y, r, { parte: p.parte, rumbo: Math.atan2(cam.y - y, cam.x - x), tipo: p.tipo, aro: p.aro, plano: p === gig, col, alfa, brillo: sube ? Math.max(0, 1 - Math.abs(dt - 620) / 260) : 0 });
    if (p.meta >= 1) estallido(c, x, y, r, dt - 950);
  }
  function cuadro(t) {
    rueda = 0; if (!F || !esc) return; const dt = Math.min(60, t - previo); let vive = false;
    if (viaje) {
      const k = viaje.ms ? lim((t - viaje.t0) / viaje.ms) : 1, p = mueve(k), hueco = 1 - viaje.salto * Math.sin(Math.PI * p);
      for (const q in cam) cam[q] = mezcla(viaje.de[q], viaje.a[q], p); cam.z *= hueco; cam.an = 1;
      anillos = viaje.anA.map((a, i) => { const d = viaje.anDe[i] || a; return { ...a, f: mezcla(d.f, a.f, p), p: mezcla(d.p, a.p, p), b: mezcla(d.b, a.b, p) }; });
      sucio = true; if (k >= 1) viaje = null; else vive = true;
    }
    const ambiente = !quieto && !pausa && !document.hidden && esc.deriva && !viaje;
    if (!vive && ambiente && !sucio && dt < 30 && !planetas.nuevos) { rueda = requestAnimationFrame(cuadro); return; }
    previo = t; if (ambiente) reloj += dt; if (sucio) { fondo(); sucio = false; }
    const c = P; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H);
    idos = idos.filter((g) => t - g.t0 < 380); for (const g of idos) { vive = true; const k = lim((t - g.t0) / 380); for (const p of g.lista) { const th = p.th + (p.a < 0 ? -1 : 1) * g.dir * k * k * 0.9, [x, y] = aPantalla(p.a * Math.cos(th), p.b * Math.sin(th)); astro(c, x, y, p.r * cam.z, { parte: p.parte, tipo: p.tipo, rumbo: Math.atan2(cam.y - y, cam.x - x), aro: p.aro, col, alfa: (1 - k) * 0.8 }); } }
    planetas.nuevos = false;
    if (cam.pl > 0.02) for (const p of planetas.values()) {
      const n = quieto ? 1 : lim((t - p.nace) / 780), q = entra(n); if (n < 1) { vive = true; planetas.nuevos = true; } if (crece(p, t)) { vive = true; planetas.nuevos = true; }
      const th = p.th + (p.a < 0 ? -1 : 1) * (Math.sin(reloj / 6500 + p.b * 0.002) * 13 / Math.max(120, p.b) - p.dir * (1 - q) * 1.25), [x, y] = aPantalla(p.a * Math.cos(th), p.b * Math.sin(th)), r = p.r * cam.z, elegido = esc.elegido === p.id;
      if (!(gig && gig.id === p.id) && x > -r * 2 && x < W + r * 2 && y > -r * 2 && y < H + r * 2) {
        if (elegido && esc.ficha) { const x2 = esc.ficha[0], k = lim(cam.eje < 0.5 ? 1 - cam.eje * 2 : 0); c.globalAlpha = k; c.strokeStyle = col.tinta; c.lineWidth = 1; c.beginPath(); c.arc(x, y, r * 1.36, 0, TAU); c.setLineDash([1, 4]); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(x + r * 1.36, y); c.lineTo(mezcla(x + r * 1.36, x2, k), y); c.stroke(); c.globalAlpha = 1; }
        pinta(c, p, t, x, y, r, (p.tenue && !elegido ? 0.6 : 1) * lim(n * 2.4) * cam.pl);
        if (elegido) p.lunas.forEach((si, i) => { const a = -2.3 + i * 0.52; astro(c, x + r * 1.36 * Math.cos(a), y + r * 1.36 * Math.sin(a), Math.max(5, r * 0.09), { parte: si ? 1 : 0, col, alfa: lim(1 - cam.eje) }); });
      }
      const el = botones.get(p.id); if (el) { const d = Math.round(Math.max(44, r * 2 + 10)), pos = `translate3d(${(x - d / 2).toFixed(1)}px,${(y - d / 2).toFixed(1)}px,0)`; if (el._d !== d) { el._d = d; el.style.width = el.style.height = `${d}px`; } if (el._p !== pos) { el._p = pos; el.style.transform = pos; } }
    }
    if (gig) {
      const k = gig.ms ? lim((t - gig.t0) / gig.ms) : 1, p = gig.sale ? mueve(k) : mueve(k); if (k < 1) vive = true; if (crece(gig, t)) vive = true;
      gig.x = mezcla(gig.d0[0], gig.a0[0], p); gig.y = mezcla(gig.d0[1], gig.a0[1], p); gig.r = mezcla(gig.d0[2], gig.a0[2], p); const alfa = gig.sale ? 1 - p : lim(k * 5);
      c.strokeStyle = col.tinta; c.lineWidth = 1; for (const [m, dash, a] of [[1.09, [1, 4], 0.7], [1.235, [], 0.55]]) { c.globalAlpha = a * alfa * p; c.setLineDash(dash); c.beginPath(); c.arc(gig.x, gig.y, gig.r * m, 0, TAU); c.stroke(); } c.setLineDash([]); c.globalAlpha = 1;
      pinta(c, gig, t, gig.x, gig.y, gig.r, alfa); if (gig.sale && k >= 1) gig = null;
    }
    if (vive || ambiente || sucio) pide();
  }
  const pide = () => { if (!rueda && F) rueda = requestAnimationFrame(cuadro); }, visible = () => { previo = performance.now(); pide(); };
  return {
    botones, pide,
    montar(a, b) { F = a.getContext("2d"); P = b.getContext("2d"); document.addEventListener("visibilitychange", visible); document.fonts?.load(`300 40px "Jost Variable"`).then(() => { sucio = true; pide(); }).catch(() => {}); pide(); return () => { cancelAnimationFrame(rueda); rueda = 0; F = null; document.removeEventListener("visibilitychange", visible); }; },
    vestir(oscuro, sinMover) { col = colores(oscuro); quieto = sinMover; sucio = true; pide(); },
    tamano(w, h) { W = w; H = h; D = Math.min(2, window.devicePixelRatio || 1); for (const c of [F, P]) { c.canvas.width = Math.round(w * D); c.canvas.height = Math.round(h * D); } sucio = true; if (F) cuadro(performance.now()); },
    pausar(si) { pausa = si; if (!si) { previo = performance.now(); pide(); } },
    desde(x, y, r) { origen = [x, y, r]; },
    /** Lleva la cámara a otra escena. e: { vista, clave, sol, rs, z, g, anillos, planetas, elegido, gigante, … }; dir: hacia dónde gira al cambiar de mes. */
    escena(e, dir = 1) {
      const t = performance.now(), nueva = !esc, salta = esc && esc.vista !== e.vista, gira = esc && !salta && esc.clave !== e.clave, a = { x: e.sol[0], y: e.sol[1], z: e.z ?? 1, g: e.g ?? 0, rs: e.rs, eje: e.eje ? 1 : 0, pl: e.planetas ? 1 : 0, an: 1 };
      if (nueva) { Object.assign(cam, a, { g: a.g - 0.5, z: a.z * 0.72, eje: 0 }); anillos = e.anillos.map((q) => ({ ...q, f: q.f * 0.6, p: q.p * 0.6, b: q.b * 0.6 })); }
      const de = { ...cam }; if (gira) de.g = a.g - dir * 0.55; const mismo = !nueva && !salta && !gira && esc.ancho !== e.ancho;
      viaje = { de, a, t0: t, ms: quieto || mismo ? 0 : e.ms ?? 780, salto: salta ? 0.26 : esc?.elegido && e.elegido && !gira && !mismo && esc.elegido !== e.elegido ? 0.55 : 0, anDe: anillos, anA: e.anillos };
      if (e.planetas) {
        const antes = planetas, sigue = esc?.clave === e.clave && antes.size > 0; if (!sigue && antes.size && !quieto && gira) idos.push({ t0: t, dir, lista: [...antes.values()] });
        planetas = new Map(e.planetas.map((p, i) => { const v = sigue && antes.get(p.id), o = v || { nace: t + (salta ? 60 : 120) + i * Math.min(38, 420 / e.planetas.length), dir: sigue ? 1 : dir }, { parte, ...resto } = p; Object.assign(o, resto); pone(o, parte, t); return [p.id, o]; }));
      }
      const g = e.gigante;
      if (g) { const v = gig && gig.id === g.id && !gig.sale ? gig : null, p = planetas.get(g.id), sale = p && esc?.planetas ? [...aPantalla(p.a * Math.cos(p.th), p.b * Math.sin(p.th)), p.r * cam.z] : origen || [W * 0.6, H * 0.4, 12], o = v || { id: g.id }; pone(o, g.parte, t); Object.assign(o, { tipo: g.tipo, sale: false, a0: [g.x, g.y, g.r], d0: v ? [v.x, v.y, v.r] : sale, t0: t, ms: quieto || (v && mismo) ? 0 : v ? 1 : 780 }); gig = o; }
      else if (gig && !gig.sale) { if (quieto) gig = null; else { const p = e.planetas && planetas.get(gig.id); Object.assign(gig, { sale: true, d0: [gig.x, gig.y, gig.r], a0: p ? [e.sol[0] + p.a * Math.cos(p.th) * a.z, e.sol[1] + p.b * Math.sin(p.th) * a.z, p.r * a.z] : [-gig.r * 0.6, gig.y + 60, gig.r * 0.5], t0: t, ms: 420 }); } }
      origen = null; esc = e; sucio = true; pide();
    },
  };
}
