// Línea de tiempo: regla, pistas y cabezal. La cámara (días por píxel y primer día visible) se mueve
// escribiendo directo en el estilo, sin pasar por React: así arrastrar y acercar van fluidos.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Minus, Plus } from "lucide-react";
import { useRecordado } from "../useEstudio";
import { fechaDe, fechaLarga, inicioMes, mayuscula, nDia, partes, sinMovimiento, tono, tope } from "./util";
import { Cabezas, Dias, Fondo, Meses, PistaEventos, PistaPersona } from "./Pistas";

const suave = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2), frena = (t) => 1 - (1 - t) ** 4;

export default function Linea({ estudio, vista, med, datos, pos, poner, elegido, hoyN, gente, cortos, ir, abrir, nueva, irHoy, irMes, agregar, asignando, recien, children }) {
  const { t, mes, todos } = estudio, { ancho: W, u } = med, quieto = sinMovimiento(estudio), enMetas = vista === "metas";
  const base = useRef(hoyN).current;                          // día 0 de las capas: los clips no se recalculan al moverse
  const zMin = W / 366, zMax = tope(6.6 * u, W / 10, 9.6 * u); // año entero / unos diez días
  const [memo, setMemo] = useRecordado("sala.camara", { nivel: 1, o: null });
  const zDe = useCallback((nivel) => zMin * (zMax / zMin) ** nivel, [zMin, zMax]);
  const [rango, setRango] = useState({ a: pos.dia - 40, b: pos.dia + 60 }), [rangoDias, setRangoDias] = useState(rango);
  const caja = useRef(null), capaA = useRef(null), capaB = useRef(null), capaM = useRef(null), cabezal = useRef(null), mango = useRef(null), esquina = useRef(null), barraZoom = useRef(null), rueda = useRef(null), fantasma = useRef(null);
  const cam = useRef(null), fin = useRef(null), nivel = useRef(memo.nivel), giro = useRef(0), gesto = useRef(null), ult = useRef({}), bucle = useRef(0);

  const centro = useCallback((dia, id) => { const s = id && datos.sitio.get(id), l = datos.porDia.get(dia); return s && s.d === dia ? dia + (s.i + 0.5) / s.k : l ? dia + 0.5 / l.length : dia + 0.5; }, [datos]);
  const limites = useMemo(() => { const n = todos.map((e) => nDia(e.fecha)).filter(Number.isFinite); return [Math.min(hoyN, ...n) - 400, Math.max(hoyN, ...n) + 800]; }, [todos, hoyN]);

  // ── cámara ──
  // Colocar los clips cuesta (la app tiene miles de reglas de estilo), así que se hace una vez por
  // acercamiento: mientras dura, las capas solo se escalan y los textos se esconden.
  const acomoda = useCallback((zb, mueve = false) => {
    const el = caja.current, r = ult.current; clearTimeout(r.reposo); r.zb = zb;
    el.style.setProperty("--z", zb); el.style.setProperty("--hueco", `${tope(0.6, zb * 0.034, 5)}px`);
    el.dataset.zoom = zb < 16 ? "lejos" : zb < 3.4 * u ? "medio" : zb < 5.4 * u ? "cerca" : "pleno";
    if (mueve) el.dataset.mueve = ""; else delete el.dataset.mueve;
  }, [u]);
  const pinta = useCallback(() => {
    const { z, o, c } = cam.current, r = ult.current;
    if (!r.zb) acomoda(z); else if (z > r.zb * 1.4) acomoda(Math.min(zMax, z * 1.4), true);
    const x = `translate3d(${(base - o) * z}px,0,0)`, k = z === r.zb ? "" : ` scaleX(${z / r.zb})`;
    capaA.current.style.transform = x + k; capaB.current.style.transform = x + k; capaM.current.style.transform = x;
    if (r.z !== z) {
      r.z = z; const cerca = tope(0, (z - 15) / 14, 1);
      capaM.current.style.setProperty("--z", z); capaM.current.style.opacity = 1 - cerca;
      for (const f of caja.current.querySelectorAll(".sala-fondo")) f.style.opacity = cerca;
      barraZoom.current.value = Math.round((Math.log(z / zMin) / Math.log(zMax / zMin)) * 100);
    }
    cabezal.current.style.transform = `translate3d(${(c - o) * z}px,0,0)`;             // fuera de la vista lo recorta su zona: ocultarlo le quitaría el foco
    const p = partes(Math.floor(o + (0.3 * W) / z)), m = z < 16 ? `${p.y}` : `${estudio.meses[p.m]} ${p.y}`;
    if (ult.current.m !== m) { ult.current.m = m; esquina.current.textContent = m; }
  }, [W, zMin, zMax, base, estudio.meses, acomoda]);
  // lo que se dibuja: lo visible y un margen a cada lado
  const cubre = useCallback((a, b, dias = [a, b]) => {
    const pide = (x, y) => (r) => { const m = Math.max(12, (y - x) * (y - x > 200 ? 0.3 : 0.8)); return x >= r.a + 2 && y <= r.b - 2 && r.b - r.a < (y - x + 2 * m) * 1.6 ? r : { a: Math.floor(x - m), b: Math.ceil(y + m) }; };
    setRango(pide(a, b)); if (dias && W / (dias[1] - dias[0]) > 14) setRangoDias(pide(...dias));      // de lejos no se ven los días sueltos
  }, [W]);
  const asienta = useCallback(() => setMemo((v) => (v.o === fin.current.o ? v : { ...v, o: fin.current.o })), [setMemo]);
  /** Lleva la cámara (z, o) y el cabezal (c) a un sitio. Se puede interrumpir: sigue desde donde vaya. */
  const mover = useCallback((d, ms = 420, curva = suave, ancla = null) => {
    cancelAnimationFrame(giro.current);
    const de = { ...(cam.current || d) }, a = { ...fin.current, ...d }; fin.current = a;
    const v0 = [de.o, de.o + W / de.z], v1 = [a.o, a.o + W / a.z];
    if (ms <= 0 || quieto || !cam.current) { cam.current = { ...a }; cubre(...v1);
      if (ancla === null || (quieto && ms > 0)) acomoda(a.z);
      pinta(); asienta();
      if (a.z !== ult.current.zb) { const r = ult.current; clearTimeout(r.reposo); caja.current.dataset.mueve = ""; r.reposo = setTimeout(() => { acomoda(cam.current.z); pinta(); }, 130); }      // con el control de acercar se espera a que pare
      return;
    }
    const lejos = Math.abs(a.o - de.o) * Math.min(a.z, de.z) > W * 4;                       // saltos muy largos: se llega desde cerca
    if (lejos) { de.o = a.o - Math.sign(a.o - de.o) * (W / a.z) * 1.2; de.z = a.z; de.c = tope(de.o, de.c, de.o + W / a.z); }
    if (lejos) cubre(Math.min(de.o, a.o), Math.max(de.o, a.o) + W / a.z); else cubre(Math.min(v0[0], v1[0]), Math.max(v0[1], v1[1]), a.z === de.z ? undefined : v1);
    if (a.z !== de.z) acomoda(Math.max(a.z, de.z), true);
    const p = ancla ?? a.c, s0 = (p - de.o) * de.z, s1 = (p - a.o) * a.z; let t0;
    const paso = (ahora) => {
      t0 ??= ahora; const q = Math.min(1, (ahora - t0) / ms), e = curva(q), z = q < 1 ? de.z * (a.z / de.z) ** e : a.z;
      if (q === 1 && (ult.current.zb !== a.z || a.z !== de.z)) acomoda(a.z);
      cam.current = q < 1 ? { z, o: a.z === de.z ? de.o + (a.o - de.o) * e : p - (s0 + (s1 - s0) * e) / z, c: de.c + (a.c - de.c) * e } : { ...a };
      pinta();
      if (q < 1) giro.current = requestAnimationFrame(paso); else { cubre(...v1); asienta(); }
    };
    giro.current = requestAnimationFrame(paso);
  }, [W, quieto, cubre, pinta, asienta, acomoda]);
  // al salir se corta en el acto (useLayoutEffect): un cuadro más y ya no habría dónde pintar
  useLayoutEffect(() => { const r = ult.current; return () => { cancelAnimationFrame(giro.current); cancelAnimationFrame(bucle.current); clearTimeout(r.reposo); }; }, []);
  const limita = useCallback((o, z) => tope(limites[0], o, limites[1] - W / z), [limites, W]);
  const enero = (n) => inicioMes(partes(n).y, 0);

  // tamaño o vista nuevos: mismo acercamiento, con el cabezal en el mismo sitio de la pantalla
  const antes = useRef({ W: 0, vista });
  useLayoutEffect(() => {
    const c = gesto.current?.tipo === "cabezal" ? cam.current.c : centro(pos.dia, elegido?.id), z = zDe(memo.nivel);
    if (!cam.current) mover({ z, c, o: memo.o ?? (memo.nivel ? c - (0.3 * W) / z : enero(c)) }, 0);
    else if (antes.current.W !== W || ult.current.zMax !== zMax) {
      const f = fin.current, x = ((f.c - f.o) * f.z) / antes.current.W, dentro = x >= 0 && x <= 1;
      mover({ z, o: memo.nivel ? (dentro ? f.c - (tope(0.08, x, 0.9) * W) / z : f.o) : enero(f.o + 180) }, antes.current.vista !== vista ? 440 : 0);
    }
    antes.current = { W, vista }; ult.current.zMax = zMax;
  }, [W, zMax, vista]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => { ult.current.z = ult.current.m = null; pinta(); }, [pinta]);

  // cabezal en su sitio; si se sale de la vista, la cámara lo trae
  const destino = centro(pos.dia, datos.porDia.has(pos.dia) ? elegido?.id || pos.id : null);
  useLayoutEffect(() => {
    if (!cam.current || gesto.current?.tipo === "cabezal") return;
    const f = fin.current, x = (destino - f.o) * f.z, borde = Math.min(1.1 * f.z, W * 0.1);
    mover(x < borde || x > W - borde ? { c: destino, o: limita(f.z < 16 ? enero(destino) : destino - (0.3 * W) / f.z, f.z) } : { c: destino }, 380);
  }, [destino, pos]); // eslint-disable-line react-hooks/exhaustive-deps

  const acercar = useCallback((v, { ms = 0, x = null } = {}) => {
    const n = nivel.current = tope(0, v, 1), z = zDe(n), f = fin.current, dentro = f.c >= f.o && f.c <= f.o + W / f.z;
    const ancla = x !== null ? f.o + x / f.z : dentro ? f.c : f.o + W / f.z / 2, sx = x !== null ? x : (ancla - f.o) * f.z;
    setMemo((m) => ({ ...m, nivel: n }));
    mover({ z, o: limita(n === 0 ? enero(ancla) : n === 1 && ms ? ancla - (0.3 * W) / z : ancla - sx / z, z) }, ms, suave, ancla);
  }, [zDe, W, setMemo, mover, limita]);

  // ── del ratón al día ──
  const local = (e) => { const el = caja.current, r = el.getBoundingClientRect(), q = r.width / el.offsetWidth || 1; return [(e.clientX - r.left) / q - med.cab, (e.clientY - r.top) / q]; };
  const bajo = useCallback((x) => {
    const { z, o } = cam.current, n = o + x / z, d = Math.floor(n), l = datos.porDia.get(d);
    if (l) return { dia: d, id: l[Math.min(l.length - 1, Math.floor((n - d) * l.length))].id };
    if (z < 16) for (let k = 1; k <= Math.ceil(7 / z); k++) for (const v of [d + k, d - k]) { const c = datos.porDia.get(v); if (c) return { dia: v, id: c[0].id }; }      // de lejos, el clip más cercano
    return { dia: d, id: null };
  }, [datos]);

  const [arrastre, setArrastre] = useState(null);             // persona que se está llevando a un evento
  const ponFantasma = (g) => { if (g && fantasma.current) fantasma.current.style.transform = `translate3d(${g.x + med.cab}px,${g.y}px,0) translate(-50%,-50%)`; };
  useLayoutEffect(() => { if (arrastre) ponFantasma(gesto.current); });      // recién aparecido, ya está bajo el ratón
  const sigue = () => {                                       // cerca del borde la línea avanza sola
    const g = gesto.current; if (!g || !g.movio) { bucle.current = 0; return; }
    const margen = 46, v = g.x < margen ? (g.x - margen) / margen : g.x > W - margen ? (g.x - W + margen) / margen : 0;
    if (!v) g.dentro = true;                                  // al entrar desde los nombres, el borde izquierdo aún no cuenta
    if (v && (g.tipo === "cabezal" || (g.dentro && g.x > 0))) { cam.current.o = limita(cam.current.o + (tope(-1.5, v, 1.5) * 13) / cam.current.z, cam.current.z); alMover(g); }
    bucle.current = v && (g.tipo === "cabezal" || g.dentro) ? requestAnimationFrame(sigue) : 0;
  };
  const alMover = (g) => {
    const { z } = cam.current;
    if (g.tipo === "cabezal") {
      cam.current.c = cam.current.o + tope(0, g.x, W) / z; const b = bajo(tope(0, g.x, W - 1));
      if (b.dia !== g.dia || b.id !== g.id) { g.dia = b.dia; g.id = b.id; poner(b.dia, b.id); }
    }
    if (g.tipo === "pan") cam.current.o = limita(g.o - (g.x - g.x0) / z, z);
    if (g.tipo === "persona") {
      const sobre = g.x > 0 && g.y > med.barra + med.regla ? bajo(g.x).id : null, ya = !!sobre && datos.porId.get(sobre).equipo.some((p) => p.id === g.socio.id);
      ponFantasma(g);
      setArrastre((a) => (a && a.sobre === sobre && a.ya === ya ? a : { socio: g.socio, sobre, ya }));
    }
    fin.current = { ...cam.current }; pinta(); cubre(cam.current.o, cam.current.o + W / z);
  };
  const empieza = (tipo, e, mas = {}) => {
    if (e.button || gesto.current) return;
    const [x, y] = local(e); cancelAnimationFrame(giro.current); fin.current = { ...cam.current };
    const el = e.currentTarget, g = gesto.current = { tipo, x, y, x0: x, y0: y, o: cam.current.o, alto: rueda.current.scrollTop, movio: tipo === "cabezal", ...mas };
    if (tipo === "cabezal") { el.setPointerCapture(e.pointerId); mango.current.focus({ preventScroll: true }); alMover(g); }
    const mueve = (ev) => {
      [g.x, g.y] = local(ev);
      if (!g.movio && Math.hypot(g.x - g.x0, g.y - g.y0) < 5) return;
      if (!g.movio) { g.movio = true; el.setPointerCapture(ev.pointerId); }
      if (tipo === "pan") rueda.current.scrollTop = g.alto - (g.y - g.y0);
      alMover(g); if (!bucle.current && tipo !== "pan") bucle.current = requestAnimationFrame(sigue);
    };
    const termina = (vale) => {
      if (gesto.current !== g) return;
      gesto.current = null; cancelAnimationFrame(bucle.current); bucle.current = 0;
      el.removeEventListener("pointermove", mueve); el.removeEventListener("pointerup", suelta); el.removeEventListener("pointercancel", corta); document.removeEventListener("keydown", escape, true);
      if (tipo === "cabezal") mover({ c: centro(g.dia, g.id) }, 200, frena);
      if (tipo === "persona") {
        const b = vale && g.movio && g.x > 0 && g.y > med.barra + med.regla ? bajo(g.x).id : null; setArrastre(null);
        if (b && !datos.porId.get(b).equipo.some((p) => p.id === g.socio.id)) { poner(nDia(datos.porId.get(b).fecha), b); agregar(b, g.socio.id); }
      }
      if (g.movio) { asienta(); ult.current.arrastro = performance.now(); }
    };
    const suelta = () => termina(true), corta = () => termina(false), escape = (ev) => { if (ev.key === "Escape") { ev.stopPropagation(); termina(false); } };
    el.addEventListener("pointermove", mueve); el.addEventListener("pointerup", suelta); el.addEventListener("pointercancel", corta); document.addEventListener("keydown", escape, true);
  };
  const clic = (e) => {                                       // un clic (no un arrastre) en las pistas lleva ahí el cabezal
    if (performance.now() - (ult.current.arrastro || 0) < 80) return;
    const id = e.target.closest("[data-id]")?.dataset.id, s = id && datos.sitio.get(id), b = s ? { dia: s.d, id } : bajo(local(e)[0]);
    poner(b.dia, b.id); mango.current.focus({ preventScroll: true });
  };
  const doble = (e) => { const id = e.target.closest("[data-id]")?.dataset.id; if (id) return abrir(id); const b = bajo(local(e)[0]); if (!b.id && b.dia >= hoyN) nueva(fechaDe(b.dia)); };

  // rueda: avanza por los meses; con Ctrl acerca y aleja donde está el ratón
  const conRueda = useRef(null);
  useEffect(() => { conRueda.current = (e) => {
    if (e.shiftKey && !e.ctrlKey) return;                     // con Mayús baja por las pistas
    e.preventDefault(); const f = fin.current, k = e.deltaMode ? 32 : 1, d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * k;
    if (e.ctrlKey || e.metaKey) acercar(nivel.current - d * 0.0016, { ms: 160, x: tope(0, local(e)[0], W) });
    else mover({ o: limita(f.o + d / f.z, f.z) }, 170, frena);
  }; });
  useEffect(() => { const l = [...caja.current.querySelectorAll(".sala-zona")], on = (e) => conRueda.current(e); l.forEach((x) => x.addEventListener("wheel", on, { passive: false })); return () => l.forEach((x) => x.removeEventListener("wheel", on)); }, []);

  // ── teclado ──
  const paso = (d) => {                                       // un día; si ese día hay varios eventos, uno por uno
    const l = datos.porDia.get(pos.dia), i = l ? Math.max(0, l.findIndex((e) => e.id === elegido?.id)) : 0;
    if (l && l[i + d] && !pos.ver) return poner(pos.dia, l[i + d].id);
    const n = pos.dia + d, m = datos.porDia.get(n); poner(n, m ? m[d > 0 ? 0 : m.length - 1].id : null);
  };
  const otro = (d) => {                                       // al evento siguiente o anterior, saltando los días libres
    const i = elegido && datos.porDia.has(pos.dia) ? todos.indexOf(elegido) + d : d > 0 ? todos.findIndex((e) => nDia(e.fecha) > pos.dia) : todos.findLastIndex((e) => nDia(e.fecha) < pos.dia);
    if (todos[i]) poner(nDia(todos[i].fecha), todos[i].id);
  };
  const teclas = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const h = { ArrowRight: () => paso(1), ArrowLeft: () => paso(-1), ArrowDown: () => otro(1), ArrowUp: () => otro(-1), PageDown: () => irMes(mes.year, mes.month + 1), PageUp: () => irMes(mes.year, mes.month - 1), Home: irHoy, "+": () => acercar(nivel.current + 0.2, { ms: 260 }), "-": () => acercar(nivel.current - 0.2, { ms: 260 }), Enter: () => elegido && datos.porDia.has(pos.dia) && abrir(elegido.id) }[e.key];
    if (h) { e.preventDefault(); h(); }
  };
  const global = useRef(null);
  useEffect(() => { global.current = teclas; });
  useEffect(() => {                                           // las flechas sirven sin haber tocado la línea, o tras pulsar un botón
    if (enMetas) return;
    const libre = () => { const r = caja.current.getBoundingClientRect(); return caja.current.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); };      // sin un formulario o aviso encima
    const on = (e) => { if (!e.defaultPrevented && e.key.startsWith("Arrow") && (e.target === document.body || (e.target.tagName === "BUTTON" && e.target.closest(".sala"))) && libre()) global.current(e); };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, [enMetas]);

  const p = partes(pos.dia), conEvento = elegido && datos.porDia.has(pos.dia), lista = datos.porDia.get(pos.dia);
  const lee = `${fechaLarga(pos.dia, estudio)}${pos.dia === hoyN ? t(", hoy", ", today") : ""}`;
  // piezas sueltas y no «estudio» entero, que cambia al navegar: así los clips no se redibujan
  const comun = { base, datos, elegido: conEvento ? elegido.id : null, t };
  const pagado = useRef(false), [pagando, setPagando] = useState("");
  const pagar = async (id) => { if (pagado.current) return; pagado.current = true; setPagando(id || "todos"); await estudio.pagarEquipo(id); pagado.current = false; setPagando(""); };
  const conDeuda = gente.filter((s) => s.debe > 0).length;
  const anio = (d) => irMes(mes.year + d, mes.month);

  return (
    <section className="sala-linea" ref={caja} aria-label={t("Línea de tiempo", "Timeline")} data-lleva={arrastre ? (arrastre.ya ? "ya" : arrastre.sobre ? "si" : "no") : undefined}>
      <div className="sala-barra">
        <button type="button" data-testid="mes-anterior" aria-label={enMetas ? t("Año anterior", "Previous year") : t("Mes anterior", "Previous month")} onClick={() => (enMetas ? anio(-1) : irMes(mes.year, mes.month - 1))}><ChevronLeft size="1.25em" /></button>
        <button type="button" data-testid="mes-siguiente" aria-label={enMetas ? t("Año siguiente", "Next year") : t("Mes siguiente", "Next month")} onClick={() => (enMetas ? anio(1) : irMes(mes.year, mes.month + 1))}><ChevronRight size="1.25em" /></button>
        <button type="button" data-testid="hoy" onClick={irHoy}>{t("Hoy", "Today")}</button>
        <p className="sala-lee" title={conEvento ? elegido.cliente : undefined}>{enMetas ? <b>{mes.year}</b> : <><b>{mayuscula(lee)}</b>{vista === "equipo" && conEvento && <span>{elegido.cliente}{elegido.hora ? `, ${elegido.hora}` : ""}</span>}</>}</p>
        {estudio.error && !estudio.cargando && <button type="button" className="sala-aviso" title={estudio.error} onClick={estudio.recargar}>{t("Sin conexión con tus datos. Reintentar", "Not connected to your data. Try again")}</button>}
        {vista === "equipo" && <button type="button" data-testid="administrar-equipo" onClick={() => ir("/socios?clasico=1")}>{t("Administrar equipo", "Manage team")}</button>}
        <div className="sala-zoom" data-fuera={enMetas || undefined} inert={enMetas}>
          <button type="button" data-testid="zoom-ano" aria-pressed={memo.nivel === 0} onClick={() => acercar(0, { ms: 900 })}>{t("Año", "Year")}</button>
          <Minus size="1em" aria-hidden="true" />
          <input ref={barraZoom} type="range" min="0" max="100" defaultValue="100" aria-label={t("Acercar la línea de tiempo", "Timeline zoom")} onChange={(e) => acercar(+e.target.value / 100)} />
          <Plus size="1em" aria-hidden="true" />
          <button type="button" data-testid="zoom-mes" aria-pressed={memo.nivel === 1} onClick={() => acercar(1, { ms: 900 })}>{t("Mes", "Month")}</button>
        </div>
      </div>
      <div className="sala-cuerpo" inert={enMetas} data-fuera={enMetas || undefined}>
        <div className="sala-fijo">
          <div className="sala-esquina" ref={esquina} aria-hidden="true" />
          <div className="sala-cab-eventos">{vista === "equipo" && gente.length > 0 ? <>
            <div><b>{t("Le debes a tu equipo", "You owe your team")}</b><small>{conDeuda ? t(conDeuda === 1 ? "A 1 persona" : `A ${conDeuda} personas`, conDeuda === 1 ? "1 person" : `${conDeuda} people`) : t("Todos están al día", "Everyone is paid up")}</small></div>
            <strong>{estudio.dinero(estudio.debeEquipo)}</strong>
            {estudio.debeEquipo > 0 && gente.length > 1 && <button type="button" data-testid="pagar-todos" disabled={!!pagando} onClick={() => pagar(null)}>{t("Pagar a todos", "Pay everyone")}</button>}
          </> : <b>{t("Eventos", "Events")}</b>}</div>
          <div className="sala-zona sala-arr" onPointerDown={(e) => { if (!e.target.closest(".sala-regla")) empieza("pan", e); }} onClick={(e) => { if (!e.target.closest(".sala-regla, .sala-libre")) clic(e); }} onDoubleClick={(e) => { if (!e.target.closest(".sala-regla")) doble(e); }}>
            <div className="sala-regla" data-testid="regla" onMouseDown={(e) => e.preventDefault()} onPointerDown={(e) => empieza("cabezal", e)} />
            <div className="sala-capa" ref={capaA}>
              <Fondo {...rangoDias} base={base} hoyN={hoyN} />
              <Dias {...rangoDias} base={base} hoyN={hoyN} dias={estudio.dias} meses={estudio.meses} />
              <PistaEventos {...comun} a={rango.a} b={rango.b} todos={todos} sobre={arrastre && !arrastre.ya ? arrastre.sobre : null} />
              {!lista && pos.dia >= hoyN && !pos.ver && !estudio.cargando && <button type="button" tabIndex={-1} className="sala-libre" style={{ "--d": pos.dia - base }} title={t(`Nueva reserva para el ${fechaLarga(pos.dia, estudio)}`, `New booking for ${fechaLarga(pos.dia, estudio)}`)} onClick={() => nueva(fechaDe(pos.dia))}><Plus size="1.2em" />{t("Reservar", "Book")}</button>}
            </div>
          </div>
        </div>
        <div className="sala-personas" ref={rueda}>
          <Cabezas gente={gente} cortos={cortos} estudio={estudio} vista={vista} pagando={pagando} pagar={pagar} toma={(socio, e) => { if (!e.target.closest("button")) empieza("persona", e, { socio }); }} ir={ir} />
          <div className="sala-zona sala-aba" onPointerDown={(e) => empieza("pan", e)} onClick={clic} onDoubleClick={doble}>
            <div className="sala-capa" ref={capaB}>
              <Fondo {...rangoDias} base={base} hoyN={hoyN} />
              {gente.map((s, i) => <PistaPersona key={s.id} i={i} {...comun} enEquipo={vista === "equipo"} dinero={estudio.dinero} redondo={estudio.redondo} socio={s.id} a={rango.a} b={rango.b} todos={todos} recien={recien.endsWith(`:${s.id}`) ? recien : ""}
                espera={asignando?.socioId === s.id ? asignando.id : arrastre?.socio.id === s.id && !arrastre.ya ? arrastre.sobre : null} />)}
            </div>
            <div className="sala-rayas" aria-hidden="true">{gente.map((s) => <i key={s.id} />)}</div>
          </div>
        </div>
        <div className="sala-cabezal-zona sala-meses-atras"><div className="sala-capa" ref={capaM}><Meses {...rango} base={base} meses={estudio.meses} /></div></div>
        <div className="sala-cabezal-zona">
          <div className="sala-cabezal" ref={cabezal}>
            <button type="button" ref={mango} role="slider" data-testid="cabezal" aria-label={t("Cabezal: día que se muestra", "Playhead: day shown")} aria-valuemin={1} aria-valuemax={partes(inicioMes(p.y, p.m + 1) - 1).d} aria-valuenow={p.d}
              aria-valuetext={`${lee}, ${conEvento ? `${elegido.cliente}${lista.length > 1 ? t(`, ${lista.indexOf(elegido) + 1} de ${lista.length}`, `, ${lista.indexOf(elegido) + 1} of ${lista.length}`) : ""}` : t("sin eventos", "no events")}`} title={t("Arrástralo o usa las flechas", "Drag it or use the arrow keys")} onPointerDown={(e) => empieza("cabezal", e)} onKeyDown={teclas} />
          </div>
        </div>
      </div>
      {children}
      {arrastre && <div className="sala-fantasma" ref={fantasma} style={{ "--c": arrastre.sobre && !arrastre.ya ? tono(datos.porId.get(arrastre.sobre).color) : undefined }}>
        <b>{cortos.get(arrastre.socio.id)}</b>{arrastre.sobre && <small>{arrastre.ya ? t("Ya va a ese evento", "Already on that event") : datos.porId.get(arrastre.sobre).cliente}</small>}
      </div>}
    </section>
  );
}
