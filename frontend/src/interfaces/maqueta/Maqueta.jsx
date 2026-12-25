// Maqueta 3D: el mes es un tablero y cada evento una torre. Lo cobrado es color; lo que falta, cristal.
import "./maqueta.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Marca, MenuMas } from "../Marco";
import { diaSemana, iso, useRecordado } from "../useEstudio";
import { cuando, useRelevo } from "./ayudas";
import Escena from "./Escena";
import { ALTO, LOSA, LOSA_G, PASO, PASO_G, TORRE_G, esquinas, partes, sitio } from "./geo";
import { Hoja, PanelDia, PanelEquipo, PanelEvento, PanelMes, PanelMetas, PanelPersona, Pasos } from "./Paneles";
import { TableroGrande, TableroMes } from "./Tableros";

const COLORES = ["#ff6b57", "#ffc53d", "#3f62e8", "#27b9ac", "#c065c9", "#f08a3c", "#5aa845"];     // una persona, un color
const BAJA = 0.22;                                                                                 // alto de las demás torres al mirar una
const centro = (t) => [t.x + t.w / 2, t.y + t.w / 2], tapa = (t) => [...centro(t), (t.solido + t.cristal) * (t.baja ? BAJA : 1), t.w];

/** Losas y torres del mes. `mira`: evento abierto; `dia`: día elegido. */
function planoMes({ eventos, mes, hoy, t, dias, meses }, mira, dia) {
  const inicio = diaSemana(iso(mes.year, mes.month, 1)), n = new Date(mes.year, mes.month + 1, 0).getDate(), filas = Math.ceil((inicio + n) / 7);
  const lugar = (d) => { const k = inicio + d - 1; return [(k % 7 - 3) * PASO, (Math.floor(k / 7) - (filas - 1) / 2) * PASO]; };
  const porDia = new Map(); for (const e of eventos) { if (!porDia.has(e.dia)) porDia.set(e.dia, []); porDia.get(e.dia).push(e); }
  const max = Math.max(1, ...eventos.map((e) => e.total)), sola = mira ? mira.dia : dia && porDia.has(+dia.slice(8)) ? +dia.slice(8) : 0;
  const torres = [], montones = [];
  let orden = 0;
  for (const [d, lista] of [...porDia].sort((a, b) => a[0] - b[0])) {
    const [x, y] = lugar(d), altas = [...lista].sort((a, b) => b.total - a.total);
    let ver = altas;
    if (altas.length > 4) { ver = altas.slice(0, 3); if (mira?.dia === d && !ver.includes(mira)) ver[2] = mira; }
    ver.forEach((e, i) => {
      const [dx, dy, w] = sitio(altas.length, i), [solido, cristal] = partes(e.total, e.pagado, max);
      torres.push({ pieza: `e:${e.id}`, evento: e, d, x: x + dx, y: y + dy, w, solido, cristal, color: e.color, i: Math.min(orden++, 16), baja: mira ? e.id !== mira.id : sola > 0 && d !== sola });
    });
    if (altas.length > 4) { const [dx, dy, w] = sitio(altas.length, 3); montones.push({ pieza: `d:${iso(mes.year, mes.month, d)}`, x: x + dx, y: y + dy, w, n: altas.length - 3, baja: sola > 0 && d !== sola }); }
  }
  const losas = Array.from({ length: n }, (_, i) => {
    const d = i + 1, fecha = iso(mes.year, mes.month, d), [x, y] = lugar(d), l = porDia.get(d) || [];
    const que = l.length === 0 ? t("libre", "free") : l.length === 1 ? `${l[0].cliente}, ${l[0].tipoNombre}` : t(`${l.length} eventos`, `${l.length} events`);
    return { pieza: `d:${fecha}`, x, y, texto: d, hoy: fecha === hoy, sel: fecha === dia || mira?.dia === d, clase: `${l.length ? "maqueta-con" : "maqueta-libre"}${fecha === hoy ? " maqueta-hoy" : ""}`, leer: t(`${dias[(inicio + i) % 7]} ${d} de ${meses[mes.month].toLowerCase()}: ${que}`, `${dias[(inicio + i) % 7]} ${d} ${meses[mes.month]}: ${que}`) };
  });
  return { filas, lugar, porDia, torres, montones, losas };
}

/** Tablero de losas grandes (metas y equipo): cada pieza trae total, pagado, color y texto. */
function planoGrande(piezas, columnas, max, mira) {
  const filas = Math.max(1, Math.ceil(piezas.length / columnas)), lugar = (i) => [(i % columnas - (columnas - 1) / 2) * PASO_G, (Math.floor(i / columnas) - (filas - 1) / 2) * PASO_G];
  const losas = Array.from({ length: columnas * filas }, (_, i) => { const [x, y] = lugar(i), p = piezas[i]; return p ? { ...p, x, y, sel: p.pieza === mira } : { id: `v${i}`, x, y }; });
  const torres = piezas.flatMap((p, i) => { if (!p.pieza) return []; const [x, y] = lugar(i), [solido, cristal] = partes(p.total, p.pagado, max); return [{ pieza: p.pieza, x: x - TORRE_G / 2, y: y - TORRE_G / 2 - 12, w: TORRE_G, solido, cristal, color: p.color, i, baja: !!mira && p.pieza !== mira }]; });
  return { columnas, filas, losas, torres };
}
/** Cámara cerca de una torre. Se arrima al lado que le toca en el tablero, así alrededor se ve lo más posible. */
const arrima = (x, y, columnas, filas, paso) => [0.2 + 0.6 * (x / paso / Math.max(1, columnas - 1) + 0.5), 0.3 + 0.7 * (y / paso / Math.max(1, filas - 1) + 0.5)];
const deCerca = (t, lado, apoyo, giro) => ({ puntos: [...esquinas(...centro(t), lado, lado), [...centro(t), t.solido + t.cristal]], centro: [...centro(t), (t.solido + t.cristal) / 2], rx: 62, rz: -25 - giro, tope: 1.6, cerca: true, apoyo });

export default function Maqueta({ estudio, vista, ir, abrir, nueva }) {
  const { t, eventos, metas, mes, hoy, cambiarMes, nombreMes, cargando } = estudio;
  // por nombre, no por deuda: al pagarle a alguien su torre no cambia de sitio ni de color
  const equipo = useMemo(() => [...estudio.equipo].sort((a, b) => a.nombre.localeCompare(b.nombre)), [estudio.equipo]);
  const [sel, setSel] = useRecordado("maqueta.sel", null);                  // null, { dia } o { evento, dia? }
  const [quien, setQuien] = useRecordado("maqueta.persona", null);
  const [lista, setLista] = useRecordado("maqueta.lista", false);
  const [visto, setVisto] = useRecordado("maqueta.visto", false);
  const [regresa] = useState(visto), [entra, setEntra] = useState(!visto);  // al volver de una ficha todo sigue en su sitio; lo que aparezca después sí entra
  useEffect(() => {
    setVisto(true);
    const id = setTimeout(() => setEntra(true), 200);                       // el tablero se pinta un instante después (primero se mide la ventana)
    return () => clearTimeout(id);
  }, [setVisto]);
  const [senalada, setSenalada] = useState(null), [enfocada, setEnfocada] = useState(null), [activa, setActiva] = useState(null);
  const raiz = useRef(null), pide = useRef(null);                           // a dónde va el foco cuando se pinte el cambio

  // un día con un solo evento es ese evento (también cuando se acaba de crear en un día que estaba libre)
  const mira = useMemo(() => {
    if (vista !== "agenda" || !sel) return null;
    if (sel.evento) return eventos.find((e) => e.id === sel.evento) || null;
    const l = eventos.filter((e) => e.fecha === sel.dia); return l.length === 1 ? l[0] : null;
  }, [vista, sel, eventos]);
  const clave = `${mes.year}-${mes.month}`, dia = vista === "agenda" && !mira && sel?.dia?.startsWith(iso(mes.year, mes.month, 1).slice(0, 7)) ? sel.dia : null;
  const persona = (vista === "equipo" && equipo.find((s) => s.id === quien)) || null;

  // ── ir y volver ──
  const abreEvento = useCallback((e, desde) => { setSel({ evento: e.id, dia: desde }); setSenalada(null); pide.current = { hoja: e.id }; }, [setSel]);
  const irA = useCallback((e) => { cambiarMes({ year: +e.fecha.slice(0, 4), month: +e.fecha.slice(5, 7) - 1 }); abreEvento(e); if (vista !== "agenda") ir("agenda"); }, [cambiarMes, abreEvento, vista, ir]);
  const delDia = useCallback((f) => eventos.filter((e) => e.fecha === f), [eventos]);
  const atras = useCallback(() => {
    if (mira) { const f = mira.fecha, varios = sel.dia && delDia(sel.dia).length > 1; setSel(varios ? { dia: sel.dia } : null); pide.current = varios ? { hoja: sel.dia } : `d:${f}`; }
    else if (dia) { setSel(null); pide.current = `d:${dia}`; }
    else if (persona) { setQuien(null); pide.current = `p:${persona.id}`; }
    else if (lista && vista === "agenda") setLista(false);
    else return false;
    setSenalada(null);
    return true;
  }, [mira, sel, dia, persona, lista, vista, delDia, setSel, setQuien, setLista]);
  const toca = useCallback((id) => {
    if (!id) { if (mira || dia || persona) atras(); return; }
    const [clase, v] = [id[0], id.slice(2)];
    if (clase === "e") { const e = eventos.find((x) => x.id === v); if (e && e !== mira) abreEvento(e, delDia(e.fecha).length > 1 ? e.fecha : undefined); }
    else if (clase === "d") { const l = delDia(v); if (l.length === 1) { if (l[0] !== mira) abreEvento(l[0]); } else { setSel({ dia: v }); pide.current = { hoja: v }; } setActiva(id); }
    else if (clase === "m") { setSel(null); cambiarMes({ year: mes.year, month: +v }); ir("agenda"); }
    else if (clase === "p") { setQuien(v); setActiva(id); pide.current = { hoja: v }; }
  }, [mira, dia, persona, atras, eventos, delDia, abreEvento, cambiarMes, mes.year, ir, setSel, setQuien]);
  const pasaMes = (n) => { pide.current = null; setSel(null); setSenalada(null); setActiva(null); cambiarMes(n); };
  const salta = useCallback((n) => {
    if (mira) { const e = eventos[eventos.indexOf(mira) + n]; if (e) setSel({ evento: e.id }); }
    else if (persona) { const s = equipo[equipo.indexOf(persona) + n]; if (s) setQuien(s.id); }
  }, [mira, eventos, persona, equipo, setSel, setQuien]);
  const ve = (v) => { pide.current = null; setSel(null); setQuien(null); setSenalada(null); setActiva(null); if (v !== vista) ir(v); };

  useEffect(() => {
    const q = pide.current, r = raiz.current;
    if (!q || (q.hoja && r.querySelector(".maqueta-cuerpo")?.dataset.clave !== q.hoja)) return;     // esa hoja aún no está pintada
    pide.current = null; r.querySelector(q.hoja ? ".maqueta-titulo" : `.maqueta-losa[data-pieza="${q}"]`)?.focus({ preventScroll: true });
  });
  useEffect(() => {
    const tecla = (e) => {
      const r = raiz.current, el = e.target;
      // con el formulario, un menú o una pregunta encima, las teclas son suyas
      if (e.ctrlKey || e.altKey || e.metaKey || !r.contains(document.elementFromPoint(innerWidth / 2, innerHeight / 2)) || r.querySelector(".if-mas-caja, .maqueta-menu")) return;
      if (e.key === "Escape") { if (atras()) e.preventDefault(); }
      else if ((mira || persona) && (e.key === "ArrowLeft" || e.key === "ArrowRight") && !el.closest?.("input, .maqueta-suelo")) { e.preventDefault(); salta(e.key === "ArrowLeft" ? -1 : 1); }
    };
    window.addEventListener("keydown", tecla, true);
    return () => window.removeEventListener("keydown", tecla, true);
  }, [atras, salta, mira, persona]);

  // ── lo que hay en el escenario ──
  const plano = useMemo(() => {
    if (vista === "agenda") return planoMes(estudio, mira, dia);
    if (vista === "metas") {
      const con = metas.meses.filter((m) => m.meta > 0), promedio = con.length ? con.reduce((s, m) => s + m.meta, 0) / con.length : 0, max = Math.max(1, promedio, ...metas.meses.map((m) => m.venta));
      const piezas = metas.meses.map((m) => {
        const nombre = estudio.meses[m.mes], esHoy = hoy.startsWith(iso(metas.year, m.mes, 1).slice(0, 7));
        return { pieza: `m:${m.mes}`, total: m.venta, pagado: m.venta, color: m.llego ? "var(--llega)" : m.meta > 0 ? "var(--falta)" : "var(--sin)", texto: nombre.slice(0, 3), hoy: esHoy, nombre, m, clase: `maqueta-abajo maqueta-con${esHoy ? " maqueta-hoy" : ""}`,
          leer: `${nombre}: ${estudio.redondo(m.venta)}${m.meta > 0 ? t(` de una meta de ${estudio.redondo(m.meta)}${m.llego ? ", ya llegaste" : ""}`, ` of a ${estudio.redondo(m.meta)} goal${m.llego ? ", reached" : ""}`) : ""}` };
      });
      return { ...planoGrande(piezas, 6, max, null), promedio, lamina: promedio > 0 ? Math.max(24, (promedio / max) * ALTO) : 0, piezas };
    }
    const n = equipo.length, max = Math.max(1, ...equipo.map((s) => s.pagado + s.debe));
    const piezas = n ? equipo.map((s, i) => ({ pieza: `p:${s.id}`, total: s.pagado + s.debe, pagado: s.pagado, color: COLORES[i % COLORES.length], texto: s.nombre.split(" ")[0], nombre: s.nombre, s, clase: "maqueta-abajo maqueta-con", leer: `${s.nombre}: ${s.debe > 0 ? t(`le debes ${estudio.dinero(s.debe)}`, `you owe ${estudio.dinero(s.debe)}`) : t("no le debes nada", "nothing owed")}` })) : Array.from({ length: 6 }, (_, i) => ({ id: `v${i}` }));
    return { ...planoGrande(piezas, n === 4 ? 2 : n && n < 4 ? n : Math.max(3, Math.ceil(Math.sqrt(n * 1.5))), max, persona && `p:${persona.id}`), piezas };
  }, [vista, estudio, mira, dia, persona, equipo, metas, hoy, t]);

  const encuadre = useMemo(() => {
    const de = (id) => plano.torres.find((x) => x.pieza === id), tapas = plano.torres.map((x) => [...centro(x), x.solido + x.cristal]);
    if (vista !== "agenda") {
      const x = persona && de(`p:${persona.id}`); if (x) return deCerca(x, LOSA_G, arrima(...centro(x), plano.columnas, plano.filas, PASO_G), 8);
      const w = plano.columnas * PASO_G + 52, h = plano.filas * PASO_G + 52;
      return { puntos: [...esquinas(0, 0, w, h, -14), ...tapas, ...(plano.lamina ? esquinas(0, 0, w - 36, h - 36, plano.lamina) : [])], centro: [0, 0, vista === "metas" ? 70 : 40], rx: 60, rz: vista === "metas" ? -31 : -35, tope: 1.25 };
    }
    if (mira) { const x = de(`e:${mira.id}`), [a, b] = plano.lugar(mira.dia); return deCerca(x, LOSA, arrima(a, b, 7, plano.filas, PASO), (Math.round(b / PASO + 9) % 3) * 10); }
    if (dia && plano.porDia.has(+dia.slice(8))) {
      const [x, y] = plano.lugar(+dia.slice(8)), suyas = plano.torres.filter((q) => q.d === +dia.slice(8)), h = Math.max(...suyas.map((q) => q.solido + q.cristal));
      return { puntos: [...esquinas(x, y, LOSA, LOSA), ...suyas.map((q) => [...centro(q), q.solido + q.cristal])], centro: [x, y, h / 2], rx: 60, rz: -36, tope: 1.7, cerca: true, apoyo: arrima(x, y, 7, plano.filas, PASO) };
    }
    return { puntos: [...esquinas(0, 13, 7 * PASO + 44, plano.filas * PASO + 70, -14), ...tapas], centro: [0, 0, 40], rx: 57, rz: -38, tope: 1.25 };
  }, [plano, vista, mira, dia, persona]);

  const rotulos = useMemo(() => {
    const deEvento = (e, fijo) => { const x = plano.torres.find((q) => q.pieza === `e:${e.id}`); return x && { id: x.pieza, pieza: fijo ? x.pieza : undefined, fijo, punto: tapa(x), nombre: e.cliente, dato: e.pasado && e.falta ? t(`faltan ${estudio.redondo(e.falta)}`, `${estudio.redondo(e.falta)} left`) : cuando(e, t) }; };
    const de = (id) => {
      if (!id) return null;
      if (id[0] === "e" && vista === "agenda") { const e = eventos.find((q) => q.id === id.slice(2)); return (e && (deEvento(e) || de(`d:${e.fecha}`))) || null; }
      if (id[0] === "d" && vista === "agenda") {
        const l = plano.porDia.get(+id.slice(-2)) || []; if (l.length === 1) return deEvento(l[0]);
        const suyas = plano.torres.filter((q) => q.d === +id.slice(-2)); if (!l.length || !id.includes(iso(mes.year, mes.month, 1).slice(0, 7))) return null;
        return { id, punto: [...plano.lugar(+id.slice(-2)), Math.max(...suyas.map((q) => tapa(q)[2])), LOSA], nombre: t(`${l.length} eventos`, `${l.length} events`) };
      }
      const x = plano.torres.find((q) => q.pieza === id), p = plano.piezas?.find((q) => q.pieza === id); if (!x || !p) return null;
      const dato = p.m ? `${estudio.redondo(p.m.venta)}${p.m.meta > 0 ? t(` de ${estudio.redondo(p.m.meta)}`, ` of ${estudio.redondo(p.m.meta)}`) : ""}` : p.s.debe > 0 ? t(`le debes ${estudio.redondo(p.s.debe)}`, `you owe ${estudio.redondo(p.s.debe)}`) : t("no le debes nada", "nothing owed");
      return { id, punto: tapa(x), nombre: p.nombre, dato };
    };
    const deHoy = vista === "metas" && hoy.startsWith(String(metas.year)) && de(`m:${+hoy.slice(5, 7) - 1}`);
    const base = vista === "metas" ? deHoy && { ...deHoy, tarde: true } : persona ? de(`p:${persona.id}`) : mira ? deEvento(mira, true) : dia || vista !== "agenda" ? null : (() => { const e = eventos.find((q) => q.id === estudio.proximo?.id); return e && deEvento(e, true); })();
    const l = [de(senalada || enfocada), base].filter(Boolean);
    return l.length === 2 && l[0].id === l[1].id ? [l[1]] : l;
  }, [plano, senalada, enfocada, vista, persona, mira, dia, eventos, estudio, metas.year, mes, hoy, t]);

  const semana = useMemo(() => estudio.dias.map((d) => d.slice(0, 3)), [estudio.dias]);
  const enfoca = useCallback((id, conTeclado) => { if (id) setActiva(id); setEnfocada(conTeclado ? id : null); }, []);
  const suelo = { activa: activa || (vista === "agenda" ? `d:${hoy}` : ""), onEnfoca: enfoca, quieto: !!mira || !!persona, entra };
  const claveTablero = vista === "agenda" ? `mes-${clave}` : vista === "metas" ? `metas-${metas.year}` : "equipo";
  const [cuadro, sale] = useRelevo(claveTablero, {
    clave: claveTablero, encuadre, rotulos, etiqueta: vista === "agenda" ? t(`Maqueta de ${nombreMes.toLowerCase()}. Muévete con las flechas.`, `Model of ${nombreMes}. Use the arrow keys.`) : vista === "metas" ? t("Maqueta del año, un mes por torre", "Model of the year, one tower per month") : t("Maqueta de tu equipo, una torre por persona", "Model of your team, one tower per person"),
    tablero: vista === "agenda" ? <TableroMes key={claveTablero} plano={plano} losas={plano.losas} torres={plano.torres} montones={plano.montones} semana={semana} etiqueta={t("Días del mes", "Days of the month")} {...suelo} />
      : <TableroGrande key={claveTablero} columnas={plano.columnas} filas={plano.filas} losas={plano.losas} torres={plano.torres} lamina={plano.lamina} etiqueta={vista === "metas" ? t("Meses del año", "Months of the year") : t("Personas", "People")} {...suelo} />,
  });

  const items = [["agenda", t("Mes", "Month"), "nav-dashboard"], ["metas", t("Metas", "Goals"), "nav-metas"], ["equipo", t("Equipo", "Team"), "nav-socios"]];
  const volver = <button type="button" className="maqueta-volver" data-testid="maqueta-volver" onClick={atras}>{mira && sel.dia && delDia(sel.dia).length > 1 ? t(`Volver al día ${mira.dia}`, `Back to day ${mira.dia}`) : persona ? t("Volver al equipo", "Back to the team") : t(`Volver a ${nombreMes.toLowerCase()}`, `Back to ${nombreMes}`)}</button>;
  const pos = mira ? eventos.indexOf(mira) : persona ? equipo.indexOf(persona) : 0, total = mira ? eventos.length : equipo.length;
  return (
    <div className="maqueta" data-testid="if-maqueta" ref={raiz} data-sale={sale || undefined} aria-busy={cargando}>
      <div className="maqueta-dentro">
        <header className="maqueta-cabeza">
          <Marca />
          <nav aria-label={t("Secciones", "Sections")}>{items.map(([v, nombre, id]) => <button key={v} type="button" data-testid={id} aria-current={v === vista ? "page" : undefined} onClick={() => ve(v)}>{nombre}</button>)}</nav>
          <MenuMas className="maqueta-mas" />
          <button type="button" className="maqueta-nueva" data-testid="new-event-btn" onClick={() => nueva()}>{t("Nueva reserva", "New booking")}</button>
        </header>
        {vista === "agenda" && (
          <Hoja entra={entra} clave={mira ? mira.id : dia || clave} arriba={mira || dia
            ? <>{volver}{mira && <Pasos antes={t("Evento anterior", "Previous event")} despues={t("Evento siguiente", "Next event")} onPaso={salta} hayAntes={pos > 0} hayDespues={pos < total - 1} />}</>
            : <><Pasos antes={t("Mes anterior", "Previous month")} despues={t("Mes siguiente", "Next month")} onPaso={pasaMes} /><span className="maqueta-anio">{mes.year}</span>{!estudio.esMesActual && <button type="button" className="maqueta-volver" onClick={() => pasaMes({ year: +hoy.slice(0, 4), month: +hoy.slice(5, 7) - 1 })}>{t("Ir a hoy", "Go to today")}</button>}</>}>
            {mira ? <PanelEvento e={mira} estudio={estudio} abrir={abrir} />
              : dia ? <PanelDia fecha={dia} semana={diaSemana(dia)} eventos={delDia(dia)} estudio={estudio} onElige={(e) => abreEvento(e, dia)} onSenala={setSenalada} nueva={nueva} />
                : <PanelMes estudio={estudio} lista={lista} setLista={setLista} onElige={(e) => abreEvento(e)} onSenala={setSenalada} nueva={nueva} irA={irA} />}
          </Hoja>
        )}
        {vista === "metas" && <Hoja entra={entra} clave={metas.year} arriba={<Pasos antes={t("Año anterior", "Previous year")} despues={t("Año siguiente", "Next year")} onPaso={(n) => pasaMes(n * 12)} />}><PanelMetas estudio={estudio} promedio={plano.promedio} ir={ir} /></Hoja>}
        {vista === "equipo" && (
          <Hoja entra={entra} clave={persona?.id || "todos"} arriba={persona && <>{volver}<Pasos antes={t("Persona anterior", "Previous person")} despues={t("Persona siguiente", "Next person")} onPaso={salta} hayAntes={pos > 0} hayDespues={pos < total - 1} /></>}>
            {persona ? <PanelPersona s={persona} color={COLORES[pos % COLORES.length]} estudio={estudio} ir={ir} irA={irA} /> : <PanelEquipo estudio={estudio} ir={ir} />}
          </Hoja>
        )}
        <Escena encuadre={cuadro.encuadre} tablero={cuadro.tablero} clave={cuadro.clave} rotulos={sale ? [] : cuadro.rotulos} etiqueta={cuadro.etiqueta} onToque={toca} onSobre={setSenalada} entra={!regresa} />
        {estudio.error && !cargando && <p className="maqueta-aviso" role="status">{t("No se pudo actualizar: puede faltar lo más reciente.", "Could not refresh: the latest changes may be missing.")} <button type="button" className="maqueta-enlace" onClick={estudio.recargar}>{t("Reintentar", "Try again")}</button></p>}
      </div>
    </div>
  );
}
