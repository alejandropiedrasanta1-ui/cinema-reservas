// Medidas de «Bandas»: dónde va cada banda en la agenda (columnas), el equipo (filas) y las metas (barras).
// Todo sale del tamaño del lienzo, así las mismas bandas pasan de una vista a otra solo cambiando de sitio.
const entre = (min, v, max) => Math.max(min, Math.min(max, v));

/** Agenda: una columna por evento; la abierta se queda casi todo el ancho. Si no caben, la tira se desplaza. */
export function columnas(n, abierta, W, H) {
  const min = entre(60, W * 0.043, 104), baja = Math.min(0.42, 0.07 * (n - 1));
  const pesos = Array.from({ length: n }, (_, i) => 1.25 - (n > 1 ? (baja * i) / (n - 1) : 0));
  const suma = pesos.reduce((a, b) => a + b, 0), hay = abierta >= 0 && n > 1;
  const minAbierta = Math.min(W * 0.94, entre(540, W * 0.5, 1100));
  const k = hay ? Math.min(W / (suma + 6.2), (W - minAbierta) / (suma - pesos[abierta])) : W / suma;
  let anchos = pesos.map((p) => Math.max(min, p * k));
  if (hay) anchos[abierta] = Math.max(minAbierta, W - anchos.reduce((s, a, i) => (i === abierta ? s : s + a), 0));
  else if (n * min <= W && anchos.reduce((a, b) => a + b, 0) > W) anchos = anchos.map(() => W / n);
  let x = 0;
  const sitios = anchos.map((a) => { const x0 = Math.round(x); x += a; return { x: x0, y: 0, w: Math.round(x) - x0, h: H }; });
  return { sitios, total: Math.round(x) };
}

/** Cuerpo del número del día: llena el ancho de la banda. 0.39 y 0.86 = ancho de una cifra (en em) estrecha y abierta. */
export const cuerpoDia = (dia, w, H, abierta) => {
  const cifras = String(dia).length;
  return abierta ? Math.min((w - 76) / (0.86 * cifras), H * 0.397) : Math.min((w - (w < 100 ? 16 : 32)) / (0.39 * cifras), H * 0.228);
};

/** Equipo: una fila por persona, repartidas en el alto; si son muchas, la lista baja. */
export function filas(n, W, H) {
  const alto = n ? Math.max(entre(92, H * 0.135, 150), Math.min(H / n, H * 0.5)) : 0;
  return { sitios: Array.from({ length: n }, (_, i) => ({ x: 0, y: Math.round(i * alto), w: W, h: Math.round((i + 1) * alto) - Math.round(i * alto) })), total: Math.round(n * alto) };
}

const LETRA = (c) => (/[iíjlI1 .,'’|()]/.test(c) ? 0.5 : /[mwMWNÑ&@%]/.test(c) ? 1.47 : 1);
/** Letra para que un nombre quepa en `sitio`: primero se estrecha y solo después se achica.
 *  Una letra normal mide 0.37 em al 50 % y crece 0.0061 em por cada punto de ancho (ya con su espaciado). */
export function ajustaNombre(texto, sitio, cuerpo) {
  const porLetra = (sitio * 0.97) / Math.max(1, [...texto].reduce((s, c) => s + LETRA(c), 0));
  const ancho = entre(50, 50 + (porLetra / cuerpo - 0.37) / 0.0061, 112);
  return { fontSize: Math.round(entre(cuerpo * 0.42, porLetra / 0.37, cuerpo)), fontStretch: `${Math.floor(ancho)}%`, letterSpacing: `${(0.004 - (ancho - 50) * 0.0008).toFixed(3)}em` };
}

/** Ancho (en em) de una cantidad con la letra de «Les debes». */
export const anchoMonto = (texto) => [...texto].reduce((s, c) => s + (/\d/.test(c) ? 0.52 : 0.28), 0.05);

/** Metas: 12 barras con la altura de lo vendido (sin ventas queda una pizca de color), y la altura de la meta de cada mes. */
export function barras(meses, W, H) {
  const tope = Math.max(1, ...meses.map((m) => Math.max(m.venta, m.meta))), alto = H - Math.max(104, H * 0.17);
  return meses.map((m, i) => { const x = Math.round((i * W) / 12), h = Math.max(6, Math.round((m.venta / tope) * alto)); return { x, y: H - h, w: Math.round(((i + 1) * W) / 12) - x, h, meta: m.meta > 0 ? Math.round((m.meta / tope) * alto) : 0 }; });
}
/** Altura (desde abajo) del nombre del mes: dentro de su barra si cabe; si no, encima, y nunca sobre la línea de la meta. */
export function etiqueta(h, meta, alto) {
  const libre = (b) => (b + alto <= h || b >= h) && !(meta && b < meta + 30 && b + alto > meta - 8);
  const abajo = Math.min(...[12, h + 6, meta + 34, Math.max(h, meta + 28) + 6].filter(libre));
  return { abajo, dentro: abajo + alto <= h };
}
/** Raya de la meta: un tramo a la altura de cada mes (seguidos e iguales, se ven como una sola). */
export const rayaMeta = (b, H) => b.map((s) => (s.meta ? `M${s.x} ${H - s.meta}h${s.w}` : "")).join("");
/** Meses seguidos con la misma meta: [{ desde, n, meta }] */
export const tramosMeta = (meses) => meses.reduce((l, m) => {
  if (!m.meta) return l;
  const u = l[l.length - 1];
  if (u && u.meta === m.meta && u.desde + u.n === m.mes) u.n += 1; else l.push({ desde: m.mes, n: 1, meta: m.meta });
  return l;
}, []);
