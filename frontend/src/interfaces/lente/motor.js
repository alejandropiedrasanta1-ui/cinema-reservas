// Lo que se mueve en el lente: el anillo, el diafragma, la aguja y el enfoque del texto. Va fuera de React
// para no redibujar la pantalla en cada cuadro, y se detiene solo cuando todo llegó a su sitio.
const HOJAS = 9, LUCES = 46, DATOS = 7, RAD = Math.PI / 180;
const tope = (v, a, b) => Math.min(b, Math.max(a, v));
const mod = (n, m) => ((n % m) + m) % m;
export const normal = (g) => mod(g + 180, 360) - 180;          // grados entre -180 y 180

// Resorte sin rebote. Es la solución exacta: da lo mismo cuánto haya durado el cuadro.
function resorte(p, meta, w, dt) {
  const d = p.x - meta, c = p.v + w * d, e = Math.exp(-w * dt);
  p.x = meta + (d + c * dt) * e; p.v = (p.v - w * c * dt) * e;
}

function rgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l), f = (n) => 255 * (l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}
// Del color del tipo de evento salen un fondo oscuro y tres luces: la suya, una vecina y otra cálida
function paleta(hex) {
  const n = parseInt(/^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "475569", 16), [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  const h = !d ? 210 : mod(60 * (M === r ? (g - b) / d : M === g ? 2 + (b - r) / d : 4 + (r - g) / d), 360);
  return [rgb(h, 0.22 + s * 0.32, 0.18), rgb(h, 0.4 + s * 0.6, 0.73), rgb(mod(h + 28, 360), 0.4 + s * 0.6, 0.8), rgb(36, 0.45 + s * 0.6, 0.74)];
}
// Cada evento tiene siempre sus mismas luces: salen de su clave
function escena(clave, hex) {
  let s = 7; for (const c of clave) s = (s * 31 + c.charCodeAt(0)) % 2147483647;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647, p = paleta(hex), v = new Float32Array(3 + LUCES * DATOS);
  s = s || 1; r(); v.set(p[0]);
  for (let i = 0; i < LUCES; i++) v.set([-320 + r() * 640, -300 + r() * 580, 14 + r() * 50, ...p[1 + Math.floor(r() * 3)], 0.26 + r() * 0.5], 3 + i * DATOS);
  return v;
}

export function crearMotor({ anillo, marcas, aguja, lienzo, blanco, alCentro, alFoco, alVer }) {
  const ctx = lienzo.getContext("2d"), giro = { x: 0, v: 0 }, iris = { x: 0, v: 0 };
  let meta = 0, metaIris = 0, paso = 12, min = -Infinity, max = Infinity, animar = true, acopla = true, mano = null;
  let centro = null, borra = 1, luz = 1, deriva = 0, funde = false, cambia = false, pedido = "", visto = "", desde = 0;
  let luces = null, metaLuces = null, borroso = null, raf = 0, antes = 0, esc = 1;

  function diafragma(a) {
    const R = 46 + 282 * a, g = 24 + 46 * (1 - a), pt = (i, r, o = 0) => { const z = (i * 360 / HOJAS + g + o) * RAD; return `${(Math.cos(z) * r).toFixed(2)} ${(Math.sin(z) * r).toFixed(2)}`; };
    let hueco = `M${pt(0, R)}`, filos = "";
    for (let i = 0; i < HOJAS; i++) { hueco += `A${R * 1.7} ${R * 1.7} 0 0 1 ${pt(i + 1, R)}`; filos += `M${pt(i, R)}L${pt(i, 480, 62)}`; }
    ctx.globalAlpha = tope((1 - a) * 14, 0, 1);
    ctx.fillStyle = "#232b32"; ctx.fill(new Path2D(`M-480 -480H480V480H-480Z${hueco}Z`), "evenodd");
    ctx.strokeStyle = "#4b5862"; ctx.lineWidth = 2.5; ctx.stroke(new Path2D(filos));
    ctx.strokeStyle = "#5b6872"; ctx.lineWidth = 3; ctx.stroke(new Path2D(`${hueco}Z`));
  }
  function pinta() {
    anillo.style.transform = `rotate(${-mod(giro.x * paso, 360)}deg)`;
    marcas.style.opacity = funde ? 1 - borra : "";
    const a = tope(iris.x, 0, 1);
    aguja.setAttribute("transform", `rotate(${(180 + (a * 10 - 5) * 11).toFixed(3)})`);
    if (luces && lienzo.width) {
      ctx.globalAlpha = 1; ctx.setTransform(esc, 0, 0, esc, lienzo.width / 2, lienzo.height / 2);
      ctx.fillStyle = `rgb(${luces[0]},${luces[1]},${luces[2]})`; ctx.fillRect(-330, -330, 660, 660);
      ctx.save(); ctx.rotate(deriva * 2.4 * RAD); ctx.scale(1.05 + luz * 0.12, 1.05 + luz * 0.12);
      for (let i = 3; i < luces.length; i += DATOS) {
        ctx.globalAlpha = luces[i + 6]; ctx.fillStyle = `rgb(${luces[i + 3]},${luces[i + 4]},${luces[i + 5]})`;
        ctx.beginPath(); ctx.arc(luces[i], luces[i + 1], luces[i + 2] * (0.34 + 0.9 * luz), 0, 7); ctx.fill();
      }
      ctx.restore(); diafragma(a);
    }
    const el = blanco();
    if (borroso && borroso !== el) { borroso.style.filter = ""; borroso.style.opacity = ""; }
    borroso = el;
    if (el) { el.style.filter = borra > 0.01 ? `blur(${(borra * 13).toFixed(2)}px)` : ""; el.style.opacity = borra > 0.01 ? (1 - tope((borra - 0.25) / 0.7, 0, 1)).toFixed(3) : ""; }
  }
  function avisaCentro() { const n = Math.round(giro.x); if (n !== centro) { centro = n; alCentro(n); } }

  function cuadro(ahora) {
    raf = 0;
    // en una PC lenta hay pocos cuadros, pero lo que tarda el cambio es lo mismo
    const dt = tope((ahora - antes) / 1000, 0.001, 0.25); antes = ahora;
    let vivo = false;
    if (!mano && (giro.x !== meta || giro.v)) {
      const x = giro.x; resorte(giro, meta, 12, dt);
      if (Math.abs(giro.x - meta) < 0.001 && Math.abs(giro.v) < 0.02) { giro.x = meta; giro.v = 0; } else vivo = true;
      deriva += giro.x - x; avisaCentro();
    }
    if (iris.x !== metaIris || iris.v) {
      resorte(iris, metaIris, 5.5, dt);
      if (Math.abs(iris.x - metaIris) < 0.0012 && Math.abs(iris.v) < 0.008) { iris.x = metaIris; iris.v = 0; } else vivo = true;
    }
    // el texto se desenfoca mientras el anillo está entre dos días o mientras cambia lo que muestra
    const lejos = Math.abs(giro.x - (mano ? Math.round(giro.x) : meta)), va = visto !== pedido ? 1 : acopla ? tope(lejos * (mano ? 1.9 : 1) - 0.12, 0, 1) : 0;
    borra = va > borra ? Math.min(va, borra + dt / 0.15) : borra + (va - borra) * (1 - Math.exp(-dt / 0.11));
    if (Math.abs(va - borra) < 0.006) borra = va; else vivo = true;
    if (visto !== pedido) { vivo = true; if (borra > 0.96 && ahora - desde > 45) { visto = pedido; alVer(); } }
    else if (funde && !cambia && borra < 0.01) funde = false;
    luz = borra > luz ? borra : luz + (borra - luz) * (1 - Math.exp(-dt / 0.26));
    if (Math.abs(luz - borra) < 0.004) luz = borra; else vivo = true;
    if (metaLuces) {
      const k = 1 - Math.exp(-dt / 0.13); let falta = 0;
      for (let i = 0; i < luces.length; i++) { const d = metaLuces[i] - luces[i]; luces[i] += d * k; falta = Math.max(falta, Math.abs(d)); }
      if (falta < 0.6) { luces.set(metaLuces); metaLuces = null; } else vivo = true;
    }
    pinta();
    if (vivo) raf = requestAnimationFrame(cuadro);
    else if (!mano) anillo.style.willChange = "";                 // quieto se dibuja nítido, sin capa aparte
  }
  function despierta() {
    if (!animar) {
      if (!mano) { giro.x = meta; giro.v = 0; }
      iris.x = metaIris; iris.v = 0; borra = luz = 0; funde = false;
      if (metaLuces) { luces.set(metaLuces); metaLuces = null; }
      avisaCentro(); pinta();
      if (visto !== pedido) { visto = pedido; alVer(); }
      return;
    }
    if (raf) return;
    anillo.style.willChange = "transform"; antes = performance.now(); raf = requestAnimationFrame(cuadro);
  }

  const motor = {
    ajusta(c) { paso = c.paso; min = c.min; max = c.max; acopla = c.acopla; animar = c.animar; despierta(); },
    /** Pone el anillo en n; con vuelo > 0 llega girando desde ahí. */
    coloca(n, vuelo = 0) { mano = null; meta = n; giro.x = n - vuelo; giro.v = 0; avisaCentro(); despierta(); },
    irA(n) {
      if (mano || n === meta) return;
      meta = n;
      const lim = Math.round(240 / paso), d = n - giro.x;       // de muy lejos no da la vuelta entera
      if (Math.abs(d) > lim) giro.x = n - Math.sign(d) * lim;
      despierta();
    },
    abre(v) { if (v !== metaIris) { metaIris = v; despierta(); } },
    escena(clave, color) { const e = escena(clave, color); if (luces) metaLuces = e; else luces = e; despierta(); },
    pide(clave) { if (clave === pedido) return; if (!pedido) visto = clave; pedido = clave; desde = performance.now(); despierta(); },
    cambiando(si) { cambia = si; if (si) funde = true; },
    agarra() { mano = { x: giro.x }; giro.v = 0; },
    mueve(dn) {
      const n = Math.round(giro.x), x = giro.x; mano.x += dn;
      giro.x = mano.x > max ? max + (mano.x - max) * 0.25 : mano.x < min ? min + (mano.x - min) * 0.25 : mano.x;
      deriva += giro.x - x; avisaCentro();
      const m = tope(Math.round(giro.x), min, max); if (m !== n) alFoco(m);
      despierta();
    },
    suelta(v = 0) { mano = null; giro.v = v; meta = tope(Math.round(giro.x + tope(v * 0.13, -6, 6)), min, max); alFoco(meta); despierta(); },
    /** Número que está en un ángulo de la pantalla (180 = junto a la marca roja). */
    en: (grados) => tope(Math.round(giro.x + normal(grados - 180) / paso), min, max),
    vecino: (d) => tope(meta + d, min, max),
    mide() {
      const lado = Math.round(lienzo.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (lado && lado !== lienzo.width) lienzo.width = lienzo.height = lado;
      esc = lienzo.width / 640;
      pinta();
    },
    destruye() { cancelAnimationFrame(raf); raf = -1; },
  };
  return motor;
}
