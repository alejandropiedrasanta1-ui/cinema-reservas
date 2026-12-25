// Sala de edición: el mes es una línea de tiempo de editor de video. Arriba el monitor con el evento que
// está bajo el cabezal y el inspector con sus cuentas; abajo una pista de eventos y una por persona.
// Agenda, equipo y metas son la misma sala: cambia cuánto ocupa la línea de tiempo.
import "./sala.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Marca, MenuMas } from "../Marco";
import { useRecordado } from "../useEstudio";
import { fechaDe, fechaLarga, inicioMes, mismoMes, nDia, nombresCortos, partes, tope } from "./util";
import Visor from "./Visor";
import Inspector from "./Inspector";
import Linea from "./Linea";
import Metas from "./Metas";
import MenuEquipo from "./MenuEquipo";

const VISTAS = [["agenda", "nav-dashboard", "Agenda", "Schedule"], ["equipo", "nav-socios", "Equipo", "Team"], ["metas", "nav-metas", "Metas", "Goals"]];

/** Medidas de la sala. Se calculan de una vez para el tamaño y la vista (no se miden mientras se anima). */
function medidas(w, h, vista, gente) {
  const u = Math.round(tope(15, 0.007 * w + 6.8, 24)), g = Math.round(u * 0.67), arriba = Math.round(u * 2.9);
  const alto = h - arriba - g * 2, visor = vista === "equipo" ? 0 : Math.round((alto - g) * (vista === "metas" ? 0.42 : 0.5));
  const cab = Math.round(vista === "equipo" ? tope(21 * u, w * 0.3, 27 * u) : tope(9.6 * u, w * 0.1, 11 * u));
  const barra = Math.round(u * 2.35), regla = Math.round(u * 1.85), linea = visor ? alto - visor - g : alto;
  const pistas = linea - barra - regla - Math.ceil(u * 0.4), n = Math.max(1, gente);
  const eventos = Math.round(vista === "equipo" ? tope(5.2 * u, pistas * 0.18, 6 * u) : tope(5.2 * u, pistas * 0.32, 7.4 * u));
  const persona = Math.floor(vista === "equipo" ? tope(4 * u, (pistas - eventos) / n, 6.2 * u) : tope(2.7 * u, (pistas - eventos) / n, 5 * u));
  return { u, g, arriba, visor, linea, cab, barra, regla, eventos, persona, ancho: w - g * 2 - cab, dentro: w - g * 2 };
}

export default function Sala({ estudio, vista, ir, abrir, nueva }) {
  const { t, todos, equipo, hoy, mes, cambiarMes } = estudio, hoyN = nDia(hoy);
  const raiz = useRef(null), [caja, setCaja] = useState(null);
  useLayoutEffect(() => {
    const el = raiz.current, mide = () => setCaja((c) => (c?.w === el.clientWidth && c?.h === el.clientHeight ? c : { w: el.clientWidth, h: el.clientHeight }));
    mide();
    const ro = new ResizeObserver(mide); ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // pistas en orden fijo: si fueran por deuda, cambiarían de lugar al pagar
  const gente = useMemo(() => [...equipo].sort((a, b) => a.nombre.localeCompare(b.nombre)), [equipo]);
  const cortos = useMemo(() => nombresCortos(gente), [gente]);
  const datos = useMemo(() => {
    const porDia = new Map(), sitio = new Map(), porId = new Map();
    for (const e of todos) { const d = nDia(e.fecha); if (!porDia.has(d)) porDia.set(d, []); porDia.get(d).push(e); porId.set(e.id, e); }
    // los eventos del mismo día se reparten la casilla del día, por hora
    for (const [d, l] of porDia) l.forEach((e, i) => sitio.set(e.id, { d, i, k: l.length }));
    return { porDia, sitio, porId };
  }, [todos]);

  // cabezal: el día en que está y, si ese día hay varios eventos, sobre cuál. ver: «mes» muestra el resumen
  const [pos, setPos] = useRecordado("sala.pos", () => ({ dia: hoyN, id: null, ver: "" }));
  const poner = useCallback((dia, id = null, ver = "") => {
    setPos({ dia, id, ver });                                // siempre nuevo: pedir el mismo día trae la vista de vuelta
    const { y, m } = partes(dia); cambiarMes({ year: y, month: m });
  }, [setPos, cambiarMes]);
  const irHoy = useCallback(() => poner(hoyN), [poner, hoyN]);
  const irMes = useCallback((y, m) => {
    const d = inicioMes(y, m), a = partes(d);
    if (mismoMes(d, hoyN)) return poner(hoyN);
    const primero = todos.find((e) => e.fecha >= fechaDe(d));
    if (primero && mismoMes(nDia(primero.fecha), d)) poner(nDia(primero.fecha), primero.id); else poner(inicioMes(a.y, a.m));
  }, [poner, hoyN, todos]);
  // si el mes se cambió en otra pantalla, el cabezal va a ese mes
  useEffect(() => { const p = partes(pos.dia); if (p.y !== mes.year || p.m !== mes.month) irMes(mes.year, mes.month); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // si al evento elegido le cambiaron la fecha en su ficha, el cabezal lo sigue
  useEffect(() => { const s = pos.id && datos.sitio.get(pos.id); if (s && s.d !== pos.dia) poner(s.d, pos.id, pos.ver); }, [datos, pos, poner]);

  const elegido = useMemo(() => {
    if (pos.ver) return null;
    const l = datos.porDia.get(pos.dia);
    if (l) return l.find((e) => e.id === pos.id) || l[0];
    if (pos.dia === hoyN) return null;
    let mejor = null, dist = Infinity;                       // el más cercano de ese mes
    for (const e of todos) { const s = datos.sitio.get(e.id), d = Math.abs(s.d - pos.dia); if (d < dist && mismoMes(s.d, pos.dia)) { mejor = e; dist = d; } }
    return mejor;
  }, [pos, datos, todos, hoyN]);

  // agregar a alguien a un evento: arrastrando su nombre o con el «+» del monitor
  const [asignando, setAsignando] = useState(null), [recien, setRecien] = useState(""), ocupado = useRef(false), { asignar } = estudio;
  const agregar = useCallback(async (id, socioId) => {
    if (ocupado.current) return;
    ocupado.current = true; setAsignando({ id, socioId }); setRecien(`${id}:${socioId}`);
    await asignar(id, socioId);
    ocupado.current = false; setAsignando(null); setTimeout(() => setRecien(""), 600);
  }, [asignar]);
  const [menu, setMenu] = useState(null);                    // botón desde el que se abrió
  useEffect(() => { setMenu(null); }, [elegido?.id, vista]);

  const med = useMemo(() => caja && medidas(caja.w, caja.h, vista, gente.length), [caja, vista, gente.length]);
  // «Nueva reserva» propone el día del cabezal cuando está libre y por venir
  const libre = pos.dia > hoyN && !pos.ver && !datos.porDia.has(pos.dia) ? fechaDe(pos.dia) : "";
  const comun = { estudio, vista, med, datos, pos, poner, elegido, hoyN, gente, cortos, ir, abrir, nueva, irHoy, irMes };
  const nombreMes = estudio.es ? estudio.nombreMes.toLowerCase() : estudio.nombreMes;

  return (
    <div className="sala" data-testid="if-sala" data-vista={vista} ref={raiz} style={med && { "--u": `${med.u}px`, "--g": `${med.g}px`, "--arriba": `${med.arriba}px`, "--visor": `${med.visor}px`, "--linea": `${med.linea}px`, "--cab": `${med.cab}px`, "--barra": `${med.barra}px`, "--regla": `${med.regla}px`, "--eventos": `${med.eventos}px`, "--persona": `${med.persona}px` }}>
      <header className="sala-cabecera">
        <Marca />
        <nav aria-label={t("Vistas", "Views")}>{VISTAS.map(([v, id, es, en]) => <button key={v} type="button" data-testid={id} aria-current={vista === v ? "page" : undefined} onClick={() => ir(v)}>{t(es, en)}</button>)}</nav>
        <button type="button" className="sala-total" data-espera={estudio.cargando || undefined} title={t("Ver el resumen del mes", "See the month summary")} onClick={() => { poner(pos.dia, null, "mes"); if (vista !== "agenda") ir("agenda"); }}>
          <span>{t(`Por cobrar en ${nombreMes}: `, `To collect in ${nombreMes}: `)}</span><span>{t("Por cobrar: ", "To collect: ")}</span>{estudio.redondo(estudio.resumen.falta)}
        </button>
        <button type="button" className="sala-nueva" data-testid="new-event-btn" title={libre ? t(`Nueva reserva para el ${fechaLarga(pos.dia, estudio)}`, `New booking for ${fechaLarga(pos.dia, estudio)}`) : undefined} onClick={() => nueva(libre)}>{t("Nueva reserva", "New booking")}</button>
        <MenuMas className="sala-mas" />
      </header>
      {med && <>
        <div className="sala-arriba" inert={vista === "equipo"}>
          <Visor {...comun} asignando={asignando} recien={recien} abrirMenu={(b) => setMenu((m) => (m ? null : b))} menuAbierto={!!menu} />
          <Inspector {...comun} />
        </div>
        <Linea {...comun} agregar={agregar} asignando={asignando} recien={recien}>
          <Metas {...comun} />
        </Linea>
        {menu && elegido && <MenuEquipo {...comun} boton={menu} cerrar={() => setMenu(null)} agregar={agregar} raiz={raiz} />}
      </>}
    </div>
  );
}
