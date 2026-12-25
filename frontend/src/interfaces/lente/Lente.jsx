// Interfaz «Lente»: un objetivo de cámara. El anillo lleva los días (o el equipo, o los meses), el diafragma
// se abre según lo cobrado y a la izquierda se lee lo que está en foco.
import "./lente.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Marca, MenuMas } from "../Marco";
import { iso, pad, useRecordado } from "../useEstudio";
import Objetivo from "./Objetivo";
import { PanelEvento, PanelLista } from "./PanelAgenda";
import PanelEquipo from "./PanelEquipo";
import PanelMetas from "./PanelMetas";
import { fechaDe, fechaLarga, nombresCortos, numeroDe } from "./piezas";

const PRIMERO = numeroDe("1990-01-01"), ULTIMO = numeroDe("2150-12-31");
const PASOS = { agenda: 12, equipo: 15, metas: 30 };               // grados entre una marca del anillo y la otra
const NAV = [["agenda", "nav-dashboard", "Agenda", "Schedule"], ["equipo", "nav-socios", "Equipo", "Team"], ["metas", "nav-metas", "Metas", "Goals"]];
let entro = false;                                                 // el lente solo entra deslizándose la primera vez

export default function Lente({ estudio, vista, ir, abrir, nueva }) {
  const { t, es, hoy, mes, meses, eventos, todos, equipo, metas, cambiarMes, cargando } = estudio;
  const quieto = useReducedMotion(), animar = estudio.animaciones && !quieto;
  const clave = `${mes.year}-${pad(mes.month + 1)}`;

  // ── qué está en foco ──
  const [dia, setDia] = useRecordado("lente.dia", ""), [elegido, setElegido] = useRecordado("lente.evento", "");
  const [conLista, setLista] = useRecordado("lente.lista", false), [socio, setSocio] = useRecordado("lente.socio", "");
  const porFecha = useMemo(() => { const m = new Map(); for (const e of todos) { const l = m.get(e.fecha); if (l) l.push(e); else m.set(e.fecha, [e]); } return m; }, [todos]);
  const inicial = useMemo(() => (estudio.esMesActual ? eventos.find((e) => e.fecha >= hoy)?.fecha || hoy : eventos[0]?.fecha || `${clave}-01`), [estudio.esMesActual, eventos, hoy, clave]);
  const foco = dia.startsWith(clave) ? dia : inicial;
  useEffect(() => { if (!cargando && dia !== foco) setDia(foco); }, [cargando, dia, foco, setDia]);
  const delDia = porFecha.get(foco), evento = delDia?.find((e) => e.id === elegido) || delDia?.[0];
  const ver = conLista && eventos.length > 0;
  const enfocar = useCallback((f, id = "") => {
    setDia(f); setElegido(id);
    if (!f.startsWith(clave)) cambiarMes({ year: +f.slice(0, 4), month: +f.slice(5, 7) - 1 });
  }, [clave, cambiarMes, setDia, setElegido]);
  const [antes, despues] = useMemo(() => {
    const i = evento ? todos.indexOf(evento) : todos.findIndex((e) => e.fecha > foco);
    return evento ? [todos[i - 1], todos[i + 1]] : i < 0 ? [todos[todos.length - 1], undefined] : [todos[i - 1], todos[i]];
  }, [todos, evento, foco]);

  // el orden de la gente no cambia mientras miras el equipo: al pagarle a alguien no salta de lugar
  const ids = useMemo(() => equipo.map((s) => s.id).sort().join(), [equipo]);
  const orden = useRef({});
  if (orden.current.de !== `${vista === "equipo"}${ids}`) orden.current = { de: `${vista === "equipo"}${ids}`, i: new Map(equipo.map((s, i) => [s.id, i])) };
  const puestos = orden.current.i;
  const gente = useMemo(() => [...equipo].sort((a, b) => puestos.get(a.id) - puestos.get(b.id)), [equipo, puestos]);
  const cortos = useMemo(() => nombresCortos(equipo), [equipo]);
  const persona = gente.findIndex((s) => s.id === socio);

  // ── lo que se lee a la izquierda cambia cuando el texto está fuera de foco (motor.js avisa con alVer) ──
  const roto = cargando && !!estudio.error;
  const vivo = useMemo(() => {
    const v = { vista, clave, dia: foco, id: evento?.id || "", lista: vista === "agenda" && ver, cargando, roto };
    return { ...v, llave: cargando ? `espera${roto}` : vista === "equipo" ? "equipo" : vista === "metas" ? `metas${clave}` : v.lista ? `lista${clave}` : `${foco}|${v.id}` };
  }, [vista, clave, foco, evento?.id, ver, cargando, roto]);
  const [visto, setVisto] = useState(vivo), ultimo = useRef(vivo), hoja = useRef(null), raiz = useRef(null);
  ultimo.current = vivo;                                           // en un efecto llegaría tarde: sin animaciones, alVer corre antes
  const alVer = useCallback(() => setVisto(ultimo.current), []);
  const enMetas = visto.vista === "metas" && vivo.vista === "metas" && !visto.cargando;
  const soloMes = useRef(enMetas); soloMes.current = enMetas;      // en metas solo se desenfoca el mes, no el año
  const blanco = useCallback(() => (soloMes.current && hoja.current?.querySelector(".lente-mes")) || hoja.current, []);
  const tipo = visto.vista;

  // ── anillo ──
  const n = tipo === "equipo" ? -(persona + 1) : tipo === "metas" ? mes.year * 12 + mes.month : numeroDe(foco);
  const mover = useCallback((k) => {
    if (tipo === "equipo") setSocio(k < 0 ? gente[-k - 1]?.id || "" : "");
    else if (tipo === "metas") cambiarMes({ year: Math.floor(k / 12), month: k % 12 });
    else enfocar(fechaDe(k));
  }, [tipo, gente, setSocio, cambiarMes, enfocar]);
  const marca = useCallback((k) => {
    if (tipo === "equipo") {
      const s = gente[-k - 1];
      if (k === 0) return !gente.length ? null : { texto: t("Todos", "All"), tam: 36, tono: "todo" };
      if (!s) return null;
      const c = cortos.get(s.id), corto = c.length > 9 ? `${c.slice(0, 8)}…` : c;
      return { texto: corto, tam: Math.min(36, Math.round(190 / corto.length)), tono: s.debe > 0 ? "con" : "sin", titulo: s.nombre };
    }
    if (tipo === "metas") {
      const m = ((k % 12) + 12) % 12, y = (k - m) / 12, x = y === metas.year ? metas.meses[m] : null;
      return { texto: meses[m].slice(0, 3).toLowerCase(), tam: 46, tono: x?.venta > 0 ? "con" : "sin", tenue: y !== metas.year, rotulo: m === 0 ? String(y) : "", corte: m === 0 ? 15 : 0, titulo: `${meses[m]} ${y}`, hoy: hoy.startsWith(`${y}-${pad(m + 1)}`) };
    }
    const f = fechaDe(k), l = porFecha.get(f), d = +f.slice(8, 10);
    return { texto: d, tam: l ? 54 : 27, tono: l ? "con" : "sin", tenue: !f.startsWith(clave), rotulo: d === 1 ? meses[+f.slice(5, 7) - 1].slice(0, 3).toLowerCase() : "", corte: d === 1 ? 6 : 0, puntos: l?.length > 1 ? Math.min(4, l.length) : 0, hoy: f === hoy, titulo: l ? `${fechaLarga(f, estudio)}: ${l.slice(0, 5).map((e) => e.cliente).join(", ")}${l.length > 5 ? "…" : ""}` : "" };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- de estudio solo importan el idioma y la fecha de hoy
  }, [tipo, gente, cortos, metas, meses, porFecha, clave, hoy, t]);

  // ── diafragma y luces ──
  const deQuien = persona >= 0 ? gente[persona] : null, mm = metas.meses[mes.month];
  const pagado = deQuien ? deQuien.pagado : equipo.reduce((s, x) => s + x.pagado, 0), debe = deQuien ? deQuien.debe : estudio.debeEquipo;
  const apertura = cargando ? 0 : vista === "equipo" ? (!equipo.length ? 0 : debe > 0 ? pagado / (pagado + debe) : 1) : vista === "metas" ? (mm.meta > 0 ? Math.min(1, mm.venta / mm.meta) : 0) : evento?.total > 0 ? evento.parte : 0;
  const [semilla, color] = cargando ? ["espera", "#475569"] : vista === "equipo" ? [`equipo${socio}`, "#4f5fc4"] : vista === "metas" ? [`metas${clave}`, "#0f766e"] : evento ? [evento.id, evento.color] : ["libre", "#475569"];

  // ── teclado: las flechas giran el anillo si el foco está en él o en ninguna parte ──
  const tecla = (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && vista === "agenda" && ver) { setLista(false); return; }
    if (e.target !== raiz.current && e.target.getAttribute("role") !== "slider") return;
    const abajo = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (abajo) {
      e.preventDefault();
      if (tipo === "agenda" && ver && /Up|Down/.test(e.key)) { const x = e.key === "ArrowDown" ? despues : antes; if (x) enfocar(x.fecha, x.id); }
      else if (tipo === "equipo") mover(Math.max(-gente.length, Math.min(0, n + (e.key === "ArrowRight" ? -1 : e.key === "ArrowLeft" ? 1 : abajo))));
      else mover(n + abajo);
    } else if (tipo === "agenda" && (e.key === "PageUp" || e.key === "PageDown")) { const x = e.key === "PageUp" ? despues : antes; e.preventDefault(); if (x) enfocar(x.fecha, x.id); }
    else if (e.key === "Home" || e.key === "End") {
      e.preventDefault(); const fin = e.key === "End";
      mover(tipo === "equipo" ? (fin ? -gente.length : 0) : tipo === "metas" ? mes.year * 12 + (fin ? 11 : 0) : numeroDe(iso(mes.year, mes.month, fin ? 31 : 1)));
    }
  };
  // si desaparece el botón que tenía el foco (al terminar de cobrar, por ejemplo) no se pierde el teclado
  const dentro = useRef(true);
  useEffect(() => { if (dentro.current && document.activeElement === document.body) raiz.current?.focus({ preventScroll: true }); });
  const [entra] = useState(() => !entro); useEffect(() => { entro = true; }, []);

  const panel = () => {
    if (visto.cargando) return visto.roto
      ? <><h1 className="lente-titulo" style={{ "--t": 50 }}>{t("No se pudo abrir tu agenda", "Could not open your schedule")}</h1><p className="lente-datos">{estudio.error}</p><Reintentar estudio={estudio} /></>
      : <p className="lente-datos lente-tarda">{t("Abriendo tu agenda", "Opening your schedule")}</p>;
    if (visto.vista === "equipo") return <PanelEquipo estudio={estudio} gente={gente} elegido={socio} elegir={setSocio} ir={ir} animar={animar} verEvento={(e) => { enfocar(e.fecha, e.id); setLista(false); ir("agenda"); }} />;
    if (visto.vista === "metas") return <PanelMetas estudio={estudio} ir={ir} animar={animar} elegir={(m) => cambiarMes({ year: mes.year, month: m })} />;
    if (visto.lista) return <PanelLista estudio={estudio} eventos={visto.clave === clave ? eventos : todos.filter((e) => e.fecha.startsWith(visto.clave))} mes={meses[+visto.clave.slice(5) - 1]} actual={evento?.id} enfocar={enfocar} cerrar={() => setLista(false)} />;
    const l = porFecha.get(visto.dia) || [], e = l.find((x) => x.id === visto.id) || l[0];
    return <PanelEvento estudio={estudio} dia={visto.dia} e={e} delDia={l} delMes={eventos.length} enfocar={enfocar} abrir={abrir} nueva={nueva} cortos={cortos} animar={animar} antes={antes} despues={despues} />;
  };

  const nombre = tipo === "equipo" ? t("Anillo del equipo", "Team ring") : tipo === "metas" ? t("Anillo de meses", "Month ring") : t("Anillo de fechas", "Date ring");
  const valorTexto = tipo === "equipo" ? deQuien?.nombre || t("Todo el equipo", "Whole team") : tipo === "metas" ? `${meses[mes.month]} ${mes.year}` : `${fechaLarga(foco, estudio)}, ${delDia ? delDia.map((e) => e.cliente).join(", ") : t("sin eventos", "no events")}`;
  const rango = tipo === "equipo" ? [0, gente.length] : tipo === "metas" ? [1, 12] : [1, new Date(mes.year, mes.month + 1, 0).getDate()];
  return (
    <div className="lente" data-testid="if-lente" ref={raiz} tabIndex={-1} onKeyDown={tecla} onFocus={() => { dentro.current = true; }} onBlur={(e) => { if (e.relatedTarget && !raiz.current.contains(e.relatedTarget)) dentro.current = false; }}>
      <div className="lente-cuerpo" data-aviso={(!cargando && !!estudio.error) || undefined}>
        <header className="lente-cabeza">
          <Marca />
          <nav>{NAV.map(([v, id, esp, eng]) => <button type="button" key={v} data-testid={id} aria-current={vista === v ? "page" : undefined} onClick={() => ir(v)}>{t(esp, eng)}</button>)}</nav>
          <button type="button" className="lente-nueva" data-testid="new-event-btn" onClick={() => nueva(vista === "agenda" && !evento && !cargando ? foco : "")}><Plus aria-hidden="true" />{t("Nueva reserva", "New booking")}</button>
          <MenuMas className="lente-mas" />
        </header>
        {!cargando && vista !== "equipo" && (
          <div className="lente-mando" data-anio={vista === "metas" || undefined}>
            <button type="button" className="lente-paso" aria-label={vista === "metas" ? t("Año anterior", "Previous year") : t("Mes anterior", "Previous month")} data-testid="lente-mes-antes" onClick={() => cambiarMes(vista === "metas" ? -12 : -1)}><ChevronLeft aria-hidden="true" /></button>
            <b aria-live="polite">{vista === "metas" ? mes.year : `${meses[mes.month]} ${es ? "de " : ""}${mes.year}`}</b>
            <button type="button" className="lente-paso" aria-label={vista === "metas" ? t("Año siguiente", "Next year") : t("Mes siguiente", "Next month")} data-testid="lente-mes-despues" onClick={() => cambiarMes(vista === "metas" ? 12 : 1)}><ChevronRight aria-hidden="true" /></button>
            {vista === "agenda" && <button type="button" className="lente-liga" data-testid="lente-hoy" disabled={foco === hoy && !ver} onClick={() => { enfocar(hoy); setLista(false); }}>{t("Hoy", "Today")}</button>}
            {vista === "agenda" && eventos.length > 0 && <button type="button" className="lente-liga" data-testid="lente-ver-lista" aria-expanded={ver} onClick={() => setLista(!ver)}>{ver ? t("Cerrar lista", "Close list") : t(`Lista de ${eventos.length}`, `List of ${eventos.length}`)}</button>}
          </div>
        )}
        <main className="lente-hoja" ref={hoja} data-panel={visto.cargando ? "espera" : visto.vista}>{panel()}</main>
        <Objetivo tipo={tipo} paso={PASOS[tipo]} n={n} min={tipo === "equipo" ? -gente.length : tipo === "metas" ? 1990 * 12 : PRIMERO} max={tipo === "equipo" ? 0 : tipo === "metas" ? 2150 * 12 : ULTIMO} marca={marca} foco={n}
          apertura={apertura} semilla={semilla} color={color} clave={vivo.llave} cambia={vista !== visto.vista} animar={animar} entra={entra && animar} blanco={blanco} alMover={mover} alVer={alVer}
          nombre={nombre} valor={tipo === "equipo" ? persona + 1 : tipo === "metas" ? mes.month + 1 : +foco.slice(8, 10)} valorTexto={valorTexto} rango={rango} />
        {!cargando && estudio.error && <div className="lente-aviso" role="status">{t("No se pudo actualizar.", "Could not refresh.")}<Reintentar estudio={estudio} chico /></div>}
      </div>
    </div>
  );
}

function Reintentar({ estudio, chico }) {
  const [va, setVa] = useState(false);
  const otra = async () => { setVa(true); await estudio.recargar(); setVa(false); };
  const b = <button type="button" className={chico ? "lente-liga" : "lente-btn"} data-testid="lente-reintentar" disabled={va} onClick={otra}>{va ? estudio.t("Probando", "Trying") : estudio.t("Reintentar", "Try again")}</button>;
  return chico ? b : <div className="lente-cobro">{b}</div>;
}
