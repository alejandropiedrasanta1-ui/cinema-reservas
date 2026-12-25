// Gravedad: motor pequeño. Esferas con peso que caen, chocan, ruedan y se duermen; dentro, un líquido que se mece.
// Todo en píxeles y segundos, a pasos fijos. Cuando nada se mueve se suelta el requestAnimationFrame: en reposo no gasta.
const PASO = 1 / 240, G = 2600, REBOTE = .36, AGARRE = .4, VUELTAS = 3, OLA = .13;
export const lim = (v, a, b) => Math.min(b, Math.max(a, v));

// ── color: el líquido sale del color del tipo de evento, con la misma claridad para todos (así la letra siempre se lee) ──
const aLab = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  return [1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s];
};
const deLch = (L, C, h) => {
  for (let c = C; ; c -= .008) {
    const a = c * Math.cos(h), b = c * Math.sin(h), l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    const v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
    if (c <= 0 || v.every((x) => x > -.002 && x < 1.002)) return `rgb(${v.map((x) => Math.round(255 * (x <= .0031308 ? 12.92 * Math.max(0, x) : 1.055 * Math.min(1, x) ** (1 / 2.4) - .055))).join(", ")})`;
  }
};
const hechos = new Map();
/** { agua, cresta, borde } de un color «#rrggbb»; tenue = ya pasó. */
export function tonos(hex, oscuro, tenue = false) {
  const clave = hex + oscuro + tenue; if (hechos.has(clave)) return hechos.get(clave);
  const [a, b] = aLab(/^#[\da-f]{6}$/i.test(hex) ? hex : "#475569"), h = Math.atan2(b, a), gris = Math.hypot(a, b) < .07, c = (gris ? .05 : .19) * (tenue ? .55 : 1);
  const t = oscuro ? { agua: deLch(tenue ? .4 : .5, c, h), cresta: deLch(tenue ? .6 : .74, c, h), borde: deLch(tenue ? .7 : .88, gris ? .03 : .07, h) } : { agua: deLch(tenue ? .85 : .77, c, h), cresta: deLch(tenue ? .93 : .88, c * .6, h), borde: deLch(tenue ? .55 : .42, gris ? .05 : .16, h) };
  hechos.set(clave, t); return t;
}

export class Motor {
  bolas = []; nodos = new Map(); gotas = []; ondas = []; g = null; izq = 0; raf = 0; resto = 0; cansa = 0; calma = 0; dormida = false; mes = null; sel = null; orden = false; quieto = false; oscuro = false;

  suelta() { cancelAnimationFrame(this.raf); this.raf = 0; }
  cierra() { this.suelta(); Object.assign(this, { g: null, mes: null, bolas: [], gotas: [], ondas: [] }); }

  /** Se le dice cómo tiene que quedar todo y él se encarga de llegar:
   *  g { w, h, izq, der, suelo, lugar: {x, y, r}, x(dia) }, datos [{ id, dia, r, nivel, tono }], sel, orden, mes, quieto, oscuro */
  pon(lienzo, { g, datos, sel = null, orden = false, mes = "", quieto, oscuro }) {
    const firma = JSON.stringify([g.w, g.h, g.izq, g.suelo, g.lugar, sel, orden, mes, quieto, datos.map((d) => [d.id, d.dia, d.r, d.nivel])]);
    if (this.g && firma === this.firma) { this.oscuro = oscuro; for (const d of datos) { const b = this.bolas.find((q) => q.id === d.id && !q.cae); if (b) b.tono = d.tono; } if (!this.raf) this.pinta(); return; }     // se releyó lo mismo: no se despierta a nadie
    this.firma = firma; const viejo = this.g, abre = this.mes !== null && this.mes !== mes, nacen = this.mes === null || abre;
    if (!viejo) { this.izq = g.izq; this.lienzo = lienzo; this.ctx = lienzo.getContext("2d"); }
    if (!viejo || viejo.w !== g.w || viejo.h !== g.h) {
      const d = Math.min(2, window.devicePixelRatio || 1); this.dpr = d; this.lienzo.width = Math.round(g.w * d); this.lienzo.height = Math.round(g.h * d);
      if (viejo) for (const b of this.bolas) { b.x *= g.w / viejo.w; b.y += g.suelo - viejo.suelo; }
    }
    Object.assign(this, { g, mes, quieto, oscuro });
    const antes = new Map(this.bolas.filter((b) => !b.cae).map((b) => [b.id, b])), sigue = datos.map((d, i) => {
      const b = !abre && antes.get(d.id); antes.delete(b ? d.id : null);
      if (!b) return this.nace(d, nacen ? (abre ? .2 : .06) + i * Math.min(.03, .4 / datos.length) : 0);
      if (d.nivel > b.fin + .0005 && !quieto) { b.chorro = 0; b.fin = d.nivel; } else if (d.nivel !== b.fin) b.fin = b.nm = d.nivel;
      return Object.assign(b, { rb: d.r, tono: d.tono, dia: d.dia });
    });
    for (const b of antes.values()) if (!quieto) sigue.push(Object.assign(b, { cae: true, modo: "libre", vy: Math.max(b.vy, 260), w: b.w + (b.x > g.w / 2 ? 2 : -2) }));
    // las nuevas esperan arriba una encima de otra, sin tocarse: así ninguna sale disparada
    if (nacen) sigue.forEach((b, i) => { if (!b.cae) for (let j = 0; j < i; j++) { const o = sigue[j], R = b.rm + o.rm + 6, dx = b.x - o.x; if (!o.cae && Math.abs(dx) < R) b.y = Math.min(b.y, o.y - Math.sqrt(R * R - dx * dx)); } });
    this.bolas = sigue;
    if (orden !== this.orden || orden) this.reparte(orden, sel);
    for (const b of this.bolas) { if (b.cae) continue; if (b.id === sel) this.sube(b); else if (b.modo === "fija") this.baja(b); b.rm = b.modo === "fija" ? g.lugar.r : b.rb; }
    Object.assign(this, { sel, orden });
    if (quieto) this.asienta(); else this.despierta();
  }
  nace(d, espera) { const r = d.r; return { ...d, rb: r, rm: r, r, vr: 0, x: lim(this.g.x(d.dia), this.g.izq + r + 2, Math.max(this.g.izq + r + 2, this.g.der - r - 2)), y: -r - 12, vx: Math.sin(d.dia * 7.3) * 90, vy: 1000, ux: 0, uy: 1000, a: d.dia * 1.7, w: 0, nivel: d.escala ? 0 : d.nivel, nm: d.nivel, fin: d.nivel, vn: 0, inc: 0, vinc: 0, ola: 0, fase: d.dia, modo: this.orden ? "fecha" : "libre", espera, hilo: 0 }; }
  sube(b) { if (b.modo !== "fija" && b.modo !== "mano") { b.modo = "fija"; if (b.espera > 0) b.espera = 0; else b.vy -= 420; } Object.assign(b, { tx: this.g.lugar.x, ty: this.g.lugar.y }); }
  baja(b) { b.modo = this.orden ? "fecha" : "libre"; b.rm = b.rb; if (b.modo === "libre") this.lanza(b); }
  // desde fuera del foso (la columna de la elegida) vuelve en un salto, sin que la pared la arrastre
  lanza(b) { if (b.x - b.rb < this.g.izq) { b.entra = true; const meta = lim(this.g.x(b.dia), this.g.izq + b.rb * 1.6, this.g.der - b.rb); b.vx = lim((meta - b.x) / .62, 300, 2200); b.vy = Math.min(b.vy, -520); } }

  /** Por fecha: cada una flota encima de su día; las que se estorban se acomodan en vertical. */
  reparte(orden, sel) {
    const { g } = this, l = this.bolas.filter((b) => !b.cae && b.id !== sel);
    if (!orden) { for (const b of l) if (b.modo === "fecha") { b.modo = "libre"; b.vx = Math.sin(b.dia * 3) * 60; b.vy = -160; } return; }
    const medio = (g.techo + g.suelo) / 2 + 10; l.forEach((b, i) => { b.tx = g.x(b.dia); b.ty = medio + ((i % 3) - 1) * b.rb * 1.1; });
    for (let v = 0; v < 260; v++) {
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i], b = l[j], dx = b.tx - a.tx, dy = b.ty - a.ty || .5, d = Math.hypot(dx, dy) || 1, s = a.rb + b.rb + 10 - d; if (s > 0) { a.tx -= dx / d * s * .3; b.tx += dx / d * s * .3; a.ty -= dy / d * s * .52; b.ty += dy / d * s * .52; } }
      const jala = v < 200 ? .22 : .04; for (const b of l) { b.tx = lim(b.tx + (g.x(b.dia) - b.tx) * jala, g.izq + b.rb + 6, g.der - b.rb - 6); b.ty = lim(b.ty + (medio - b.ty) * .012, g.techo + b.rb, g.suelo - b.rb - 24); }
    }
    for (const b of l) if (b.modo === "libre") { b.modo = "fecha"; b.entra = false; }
  }

  // ── con el ratón ──
  toma(id, x, y) { const b = this.bolas.find((q) => q.id === id && !q.cae); if (!b) return; if (b.modo !== "mano") Object.assign(b, { modo: "mano", dx: (b.x - x) / b.r, dy: (b.y - y) / b.r, entra: false, rm: b.rb, espera: 0 }); b.tx = x + b.dx * b.r; b.ty = Math.min(y + b.dy * b.r, this.g.suelo - b.r); this.despierta(); }
  lanzar(id, vx, vy) { const b = this.bolas.find((q) => q.id === id); if (!b || b.modo !== "mano") return; const v = Math.hypot(vx, vy), k = v > 2600 ? 2600 / v : 1; Object.assign(b, { modo: this.orden ? "fecha" : "libre", vx: vx * k, vy: vy * k }); if (this.orden) this.reparte(true, this.sel); else if (b.x - b.r < this.g.izq) this.lanza(b); this.despierta(); }

  // ── el tiempo ──
  despierta() { this.dormida = false; this.cansa = this.calma = 0; if (this.quieto || this.raf) return; this.t = performance.now(); this.raf = requestAnimationFrame(this.cuadro); }
  cuadro = (t) => {
    this.resto += lim((t - this.t) / 1000, 0, .034); this.t = t;
    for (; this.resto >= PASO; this.resto -= PASO) this.paso(PASO);
    this.pinta(); this.raf = this.reposa() ? 0 : requestAnimationFrame(this.cuadro);
  };
  /** Sin animaciones: se simula todo de una vez, sin dibujarlo, y se pinta ya asentado. */
  asienta() {
    this.suelta(); this.izq = this.g.izq; this.gotas = []; this.ondas = []; this.dormida = false; this.cansa = this.calma = 0; let y = this.g.suelo * .5; const h = 1 / 150;
    for (const b of this.bolas) { Object.assign(b, { r: b.rm, vr: 0, nivel: b.nm = b.fin, vn: 0, chorro: undefined, entra: false, hilo: b.modo === "fecha" ? 1 : 0, vx: 0, vy: 0, w: 0, espera: 0 }); if (b.modo !== "libre") Object.assign(b, { x: b.tx, y: b.ty }); else if (!b.puesta || b.x - b.r < this.izq) { b.x = lim(this.g.x(b.dia), this.izq + b.r + 1, Math.max(this.izq + b.r + 1, this.g.der - b.r - 1)); y -= b.r * 1.1; b.y = y; y -= b.r * 1.1; } b.puesta = b.modo === "libre"; }
    for (let n = 0; n < 1500 && !this.dormida; n++) this.paso(h);
    for (const b of this.bolas) Object.assign(b, { inc: 0, vinc: 0, ola: 0 });
    this.pinta();
  }
  reposa() {
    if (this.gotas.length || this.ondas.length || Math.abs(this.izq - this.g.izq) > .5) return false;
    return this.bolas.every((b) => !b.cae && !(b.espera > 0) && b.chorro === undefined && Math.abs(b.r - b.rm) < .3 && Math.abs(b.inc) < .005 && Math.abs(b.vinc) < .04 && b.ola < .003 && Math.abs(b.nivel - b.nm) < .002
      && (b.modo === "libre" ? this.dormida : Math.abs(b.x - b.tx) < .5 && Math.abs(b.y - b.ty) < .5 && Math.abs(b.vx) + Math.abs(b.vy) < 5 && (b.modo !== "fecha" || b.hilo > .99)));
  }

  paso(h) {
    const { g } = this, solidas = [], toques = [], roce = Math.exp(-h * (.2 + Math.max(0, this.cansa - 1.3) * 1.5)); this.cansa += h;
    const pared = (g.izq - this.izq) * (1 - Math.exp(-h * 8)); this.izq += pared;
    for (const b of this.bolas) {
      if (b.espera > 0) { b.espera -= h; continue; }
      b.ux = b.vx; b.uy = b.vy; b.vr += ((b.rm - b.r) * 130 - b.vr * 17) * h; b.r += b.vr * h; b.peso = b.modo === "mano" ? 0 : 1 / (b.r * b.r);
      if (b.modo === "libre") { if (this.dormida && !b.cae) continue; b.vy += G * h * (b.cae ? 1.4 : 1); b.vx *= roce; b.vy *= roce; b.w *= roce; }
      else if (b.modo === "mano") { b.vx = (b.tx - b.x) * 26; b.vy = (b.ty - b.y) * 26; b.w *= Math.exp(-h * 3); }
      else { b.vx += ((b.tx - b.x) * 68 - b.vx * 13) * h; b.vy += ((b.ty - b.y) * 68 - b.vy * 13) * h; b.w += (-b.a % (Math.PI * 2) * 6 - b.w * 5) * h; }
      b.hilo = lim(b.hilo + (b.modo === "fecha" ? h * 1.8 : -h * 6), 0, 1); b.x0 = b.x; b.y0 = b.y; b.x += b.vx * h; b.y += b.vy * h;
      if (!b.cae && (b.modo === "libre" || b.modo === "mano")) solidas.push(b);
    }
    this.bolas = this.bolas.filter((b) => !b.cae || b.y < g.h + b.r + 40);
    // posiciones: nadie se encima, nadie atraviesa el suelo ni las paredes
    const n = solidas.length, tabla = (this.tabla ??= []); tabla.length = n * n + n * 3; tabla.fill(null);
    const apunta = (k, a, b, nx, ny, fuerza) => { if (tabla[k]) tabla[k].l += fuerza; else toques.push(tabla[k] = { a, b, nx, ny, l: fuerza }); };
    for (let v = 0; v < VUELTAS; v++) {
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = solidas[i], b = solidas[j], dx = b.x - a.x, dy = b.y - a.y, R = a.r + b.r, d2 = dx * dx + dy * dy, p = a.peso + b.peso; if (d2 >= R * R || !p) continue;
        const d = Math.sqrt(d2) || .01, nx = dx / d, ny = dy / d, f = Math.min(R - d, 7) / p; a.x -= nx * f * a.peso; a.y -= ny * f * a.peso; b.x += nx * f * b.peso; b.y += ny * f * b.peso; apunta(i * n + j, a, b, nx, ny, f);
      }
      solidas.forEach((b, i) => {
        if (b.entra && b.x - b.r >= this.izq) b.entra = false; const m = 1 / (b.peso || 1), K = n * n + i * 3;
        let s = b.y + b.r - g.suelo; if (s > 0) { b.y -= s; apunta(K, b, null, 0, 1, s * m); }
        s = b.x + b.r - g.der; if (s > 0) { b.x -= s; apunta(K + 1, b, null, 1, 0, s * m); }
        s = this.izq + b.r - b.x; if (s > 0 && !b.entra) { b.x += s; apunta(K + 2, b, null, -1, 0, s * m); }
      });
    }
    // velocidades: rebote, agarre (que las hace rodar) y rodadura
    for (const b of solidas) if (b.modo === "libre") { b.vx = lim((b.x - b.x0) / h, -1800, 1800); b.vy = lim((b.y - b.y0) / h, -1500, 3000); }
    for (const { a, b, nx, ny, l } of toques) {
      const q = b || { vx: nx < 0 ? lim(pared / h, -900, 900) : 0, vy: 0, ux: 0, uy: 0, w: 0, r: 0, peso: 0 }, p = a.peso + q.peso; if (!p) continue;
      const va = (a.ux - q.ux) * nx + (a.uy - q.uy) * ny, j = ((a.vx - q.vx) * nx + (a.vy - q.vy) * ny + (va > 70 ? REBOTE * va : 0)) / p;
      a.vx -= nx * j * a.peso; a.vy -= ny * j * a.peso; q.vx += nx * j * q.peso; q.vy += ny * j * q.peso;
      const vt = -(a.vx - q.vx) * ny + (a.vy - q.vy) * nx + a.w * a.r + q.w * q.r, tope = AGARRE * (l / h + Math.max(0, j)), k = lim(vt / (3 * p), -tope, tope);
      a.vx += ny * k * a.peso; a.vy -= nx * k * a.peso; a.w -= 2 * k * a.peso / a.r; if (b) { q.vx -= ny * k * q.peso; q.vy += nx * k * q.peso; q.w -= 2 * k * q.peso / q.r; }
      a.w *= 1 - 1.6 * h; if (b) b.w *= 1 - 1.6 * h; else if (ny) a.vx *= 1 - .9 * h;
    }
    let max = 0; for (const b of solidas) max = Math.max(max, Math.hypot(b.vx, b.vy));
    const llegando = this.bolas.some((b) => b.espera > 0 || (!b.cae && b.modo === "libre" && Math.abs(b.r - b.rm) > .5)) || Math.abs(this.izq - g.izq) > .5;
    this.calma = max < 14 && !llegando ? this.calma + h : 0;
    if (this.calma > .3 && !this.dormida) { this.dormida = true; for (const b of solidas) b.vx = b.vy = b.w = 0; }
    this.liquido(h);
  }

  liquido(h) {
    const cans = .8 * Math.max(0, this.cansa - 1);
    for (const b of this.bolas) {
      if (b.espera > 0) continue;
      const quieta = this.dormida && b.modo === "libre" && !b.cae, dx = quieta ? 0 : b.vx - b.ux, dy = quieta ? 0 : b.vy - b.uy - (b.modo === "libre" ? G * h : 0);
      if (!quieta) b.a += b.w * h;
      b.vinc += -b.inc * 80 * h - b.vinc * (2.2 + cans) * h - lim(dx, -900, 900) * .0042; b.inc = lim(b.inc + b.vinc * h, -.42, .42);
      b.ola = Math.min(OLA, b.ola * Math.exp(-h * (1.5 + cans)) + (Math.abs(dx) + Math.abs(dy)) * .00009); b.fase += h * 8.5;
      b.vn += ((b.nm - b.nivel) * 46 - b.vn * 11) * h; b.nivel = lim(b.nivel + b.vn * h, 0, 1.03);
      if (b.chorro === undefined) continue;
      const t = b.chorro; b.chorro += h;
      if (t < .16) continue;
      if (t < .16 + h) { b.vy += 330; b.nm = b.fin; }                        // el chorro la empuja hacia abajo y rebota
      if (t < .72) { b.ola = Math.min(OLA, b.ola + h * .3); if (Math.random() < h * 34) this.gotas.push({ x: b.x, y: b.y + b.r * (1 - 2 * b.nivel), vx: (Math.random() - .5) * 460, vy: -260 - Math.random() * 420, r: b.r * (.018 + Math.random() * .035), t: 0, c: b.tono }); }
      if (t > .95) { b.chorro = undefined; if (b.fin >= .9995) { b.vy -= b.modo === "libre" ? 1100 : 1250; this.dormida = false; this.cansa = this.calma = 0; this.ondas.push({ x: b.x, y: b.y, r: b.r, t: 0, c: b.tono, ya: new Set([b]) }); } }
    }
    for (const q of this.gotas) { q.t += h; q.vy += G * .6 * h; q.x += q.vx * h; q.y += q.vy * h; } this.gotas = this.gotas.filter((q) => q.t < .6);
    for (const o of this.ondas) { o.t += h; const R = o.r + o.t * 1700; for (const b of this.bolas) { if (o.ya.has(b) || b.modo !== "libre" || b.cae) continue; const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy) || 1; if (d - b.r < R) { o.ya.add(b); const f = 900 * Math.max(.25, 1 - d / 1800); b.vx += dx / d * f; b.vy += dy / d * f * .4 - f * .7; b.w += dx / d * 5; } } } this.ondas = this.ondas.filter((o) => o.t < .7);
  }

  // ── el dibujo ──
  pinta() {
    const { ctx: c, g } = this; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, g.w, g.h); c.lineCap = "round";
    for (const b of this.bolas) if (b.hilo > 0 && b.modo !== "fija") { const x = g.x(b.dia), y = b.y + (g.suelo - b.y) * b.hilo; c.strokeStyle = c.fillStyle = b.tono.borde; c.lineWidth = 2; c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo(x, (b.y + b.r + g.suelo) / 2, x, y); c.stroke(); if (b.hilo >= .98) { c.beginPath(); c.arc(x, g.suelo, 6, 0, 7); c.fill(); } }
    const capa = (b) => (b.cae ? 0 : b.modo === "mano" ? 2 : b.modo === "fija" ? 3 : 1);
    for (const o of this.ondas) { const k = o.t / .7; c.globalAlpha = (1 - k) ** 1.5; c.strokeStyle = o.c.agua; c.lineWidth = 4 + 26 * (1 - k); c.beginPath(); c.arc(o.x, o.y, o.r + o.t * 1700, 0, 7); c.stroke(); } c.globalAlpha = 1;
    for (const b of [...this.bolas].sort((a, b) => capa(a) - capa(b))) if (!(b.espera > 0)) this.esfera(b);
    for (const q of this.gotas) { c.fillStyle = q.c.agua; c.globalAlpha = 1 - (q.t / .6) ** 3; c.beginPath(); c.arc(q.x, q.y, q.r, 0, 7); c.fill(); } c.globalAlpha = 1;
    for (const b of this.bolas) { const n = !b.cae && this.nodos.get(b.id); if (!n) continue; if (n.radio !== b.rm) { n.radio = b.rm; n.style.setProperty("--r", `${b.rm.toFixed(1)}px`); n.dataset.talla = b.rm > 150 ? "g" : b.rm > 88 ? "m" : b.rm > 62 ? "c" : "x"; } n.style.transform = `translate3d(${(b.x - b.rm).toFixed(2)}px, ${(b.y - b.rm).toFixed(2)}px, 0) scale(${(b.r / b.rm).toFixed(4)})`; }
  }
  esfera(b) {
    const { ctx: c, oscuro } = this, { r, tono } = b, borde = lim(r * .028, 2.5, 9); c.save(); c.translate(b.x, b.y);
    const s = b.nivel >= .998 ? -r * 1.06 : b.nivel <= .002 ? r * 1.1 : r * (1 - 2 * b.nivel), ola = b.nivel >= .998 ? 0 : b.ola * r * Math.min(1, 5 * b.nivel, 5 * (1.02 - b.nivel));
    c.beginPath(); c.arc(0, 0, r - borde / 2, 0, 7); c.fillStyle = oscuro ? "#0d2740" : "#f3f9ff"; c.fill(); c.save(); c.clip();
    const capa = (color, alza, giro) => { c.beginPath(); c.moveTo(-r * 1.3, r * 2); for (let i = -8; i <= 8; i++) { const u = i / 8 * 1.3; c.lineTo(u * r, s - alza + ola * (Math.sin(u * 3.4 + b.fase * giro) + .45 * Math.sin(u * 6.1 - b.fase * 1.3 * giro))); } c.lineTo(r * 1.3, r * 2); c.closePath(); c.fillStyle = color; c.fill(); };
    c.rotate(b.inc); capa(tono.cresta, lim(r * .035, 3, 12), -1); capa(tono.agua, 0, 1); c.rotate(-b.inc);
    if (b.chorro !== undefined) { const t = b.chorro, y0 = t < .72 ? -b.y : -b.y + (t - .72) * 5200, y1 = Math.min(s + 6, -b.y + t * 6200), x = Math.sin(t * 26) * r * .012; c.restore(); if (y1 > y0) { c.strokeStyle = tono.agua; c.lineWidth = r * .13; c.beginPath(); c.moveTo(x, y0); c.lineTo(0, y1); c.stroke(); c.strokeStyle = tono.cresta; c.lineWidth = r * .03; c.beginPath(); c.moveTo(x - r * .025, y0); c.lineTo(-r * .025, y1); c.stroke(); } c.save(); }
    if (b.escala) { c.strokeStyle = tono.borde; c.lineWidth = 3; for (let i = 1; i < 20; i++) { const y = r * (1 - i / 10), x = Math.sqrt(r * r - y * y) - borde - 7; c.beginPath(); c.moveTo(x, y); c.lineTo(x - r * (i % 5 ? .028 : .07), y); c.stroke(); } }
    c.restore();
    // brillos planos (no giran: la luz no se mueve) y las muescas del vidrio, que sí ruedan
    c.strokeStyle = oscuro ? "rgba(234, 245, 255, .55)" : "#ffffff"; c.lineWidth = lim(r * .06, 3, 22); c.beginPath(); c.arc(0, 0, r * .85, -3.02, -2.48); c.stroke(); c.beginPath(); c.arc(0, 0, r * .85, -2.3, -2.29); c.stroke();
    c.strokeStyle = tono.borde; c.lineWidth = borde; c.beginPath(); c.arc(0, 0, r - borde / 2, 0, 7); c.stroke();
    c.lineWidth = borde * 1.5; for (const [de, largo] of [[.5, .34], [1.05, .03], [2.6, .2]]) { c.beginPath(); c.arc(0, 0, r - borde * 2.4, b.a + de, b.a + de + largo); c.stroke(); }
    c.restore();
  }
}
