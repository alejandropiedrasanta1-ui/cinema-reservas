// Edificio: cada día del mes es una ventana de una fachada art déco. Hay luz si hay evento; la persiana tapa lo que falta cobrar.
import "./edificio.css";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Numero from "@/components/motion/Numero";
import { Marca } from "../Marco";
import { diasDelMes, diaSemana, iso, useRecordado } from "../useEstudio";
import { useLista } from "../base/listas";
import { Buscador, Cobro, Filtros, IrA, Nueva, useMenu } from "../base/piezas";
import { Cielo, Escena, Fuegos, useHora } from "./Dibujos";
import { Cabina, Departamento, Obra, Recepcion } from "./Cuartos";
import { corto, cuando, estadoDe } from "./textos";

export default function Edificio({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto } = estudio, menu = useMenu(estudio), [fase, h] = useHora(), clave = vista === "ficha" ? id : vista;
  // al cambiar de pantalla se abren las puertas del ascensor
  const [puertas, setPuertas] = useState(0), primera = useRef(true);
  useEffect(() => { if (primera.current) { primera.current = false; return undefined; } if (quieto) return undefined; setPuertas((n) => n + 1); const x = setTimeout(() => setPuertas(0), 520); return () => clearTimeout(x); }, [clave, quieto]);
  const tienda = (m) => <IrA key={m.id} m={m} vista={vista} ir={ir} className="ed-tienda"><i aria-hidden="true" /><span>{m.nombre}</span></IrA>;
  return (
    <div className="ed" data-testid="if-edificio" data-hora={fase}>
      <main className={`ed-escenario ed-v-${vista}`} key={clave}>
        {["agenda", "metas"].includes(vista) && <Cielo fase={fase} h={h} />}
        {vista === "agenda" && <Agenda {...{ estudio, abrir, nueva }} />}
        {vista === "lista" && <Timbres {...{ estudio, abrir }} />}
        {vista === "ficha" && <Departamento key={id} {...{ id, estudio, ir }} />}
        {vista === "equipo" && <Recepcion {...{ estudio, abrir }} />}
        {vista === "metas" && <Obra {...{ estudio }} />}
        {pagina && <Cabina {...{ vista, secciones, pagina, quieto, estudio }} nombre={menu.find((m) => m.id === vista)?.nombre} />}
      </main>
      <footer className="ed-calle">
        <nav aria-label={t("Pantallas", "Screens")}>{menu.filter((m) => m.principal).map(tienda)}</nav>
        <div className="ed-portal"><Marca className="ed-marca" /><Nueva nueva={nueva} estudio={estudio} className="ed-puerta" /></div>
        <nav aria-label={t("Más pantallas", "More screens")}>{menu.filter((m) => !m.principal).map(tienda)}</nav>
      </footer>
      {puertas > 0 && <div className="ed-puertas" key={puertas} aria-hidden="true"><i /><i /></div>}
    </div>
  );
}

/** Una ventana: apagada si el día está libre; con luz, su silueta y su persiana si hay evento. */
function Ventana({ c, i, sel, elegir, nueva, estudio, copia }) {
  const { t, dias, dinero } = estudio;
  if (!c) return <div className="ed-celda ed-ciega" aria-hidden="true"><span /></div>;
  const { dia, fecha, evs, hoy } = c, ver = evs.slice(0, 3), P = copia ? "span" : "button";
  return <div className="ed-celda" data-hoy={hoy || undefined} data-elegida={evs.some((e) => e.id === sel) || undefined} style={{ "--i": i }}>
    <b className="ed-num" aria-hidden="true">{dia}</b>
    <div className="ed-marco">
      {!evs.length && <P className="ed-vidrio" {...(copia ? {} : { type: "button", onClick: () => nueva(fecha), "aria-label": t(`${dias[i % 7]} ${dia}, libre: nueva reserva`, `${dias[i % 7]} ${dia}, free: new booking`) })} />}
      {ver.map((e, k) => <P key={e.id} className="ed-luz" {...(copia ? {} : { type: "button", "aria-pressed": e.id === sel, onClick: () => elegir(e.id), "data-testid": `ev-${e.id}`, "aria-label": `${dias[e.semana]} ${dia} ${e.hora}, ${e.cliente}, ${e.tipoNombre}, ${e.falta > 0 ? t(`debe ${dinero(e.falta)}`, `owes ${dinero(e.falta)}`) : t("pagado", "paid")}` })}><Escena tipo={e.tipo} /><i className="ed-persiana" style={{ "--v": e.parte }} />{k === 2 && evs.length > 3 && <em>+{evs.length - 3}</em>}</P>)}
      {evs.length > 0 && <span className="ed-jardinera" aria-hidden="true">{evs.length === 1 ? <><span className="ed-corto">{corto(evs[0].cliente)}</span><span className="ed-largo">{evs[0].cliente}</span></> : <span>{t(`${evs.length} eventos`, `${evs.length} events`)}</span>}</span>}
      {hoy && <i className="ed-toldo" aria-hidden="true" />}
      <span className="ed-hojas" aria-hidden="true"><i /><i /></span>
    </div>
  </div>;
}
const celdasDe = ({ mes, eventos, hoy }) => {
  const n = diasDelMes(mes.year, mes.month), antes = diaSemana(iso(mes.year, mes.month, 1)), l = Array(antes).fill(null);
  for (let d = 1; d <= n; d++) { const fecha = iso(mes.year, mes.month, d); l.push({ dia: d, fecha, evs: eventos.filter((e) => e.dia === d), hoy: fecha === hoy }); }
  while (l.length % 7) l.push(null);
  return l;
};
function Fachada({ de, sel, elegir, nueva, estudio, copia, lado, fiesta }) {
  const l = celdasDe(de), pisos = l.length / 7;
  return <div className="ed-fachada" data-copia={copia || undefined} data-lado={lado || undefined} aria-hidden={copia || undefined} role={copia ? undefined : "group"} aria-label={copia ? undefined : estudio.t(`Días de ${estudio.nombreMes}`, `Days in ${estudio.nombreMes}`)}>
    {Array.from({ length: pisos }, (_, p) => <div key={p} className="ed-piso" data-fiesta={fiesta === p || undefined}>{l.slice(p * 7, p * 7 + 7).map((c, i) => <Ventana key={i} {...{ c, sel, elegir, nueva, estudio, copia }} i={p * 7 + i} />)}</div>)}
  </div>;
}

function Agenda({ estudio, abrir, nueva }) {
  const { t, eventos, nombreMes, mes, dias, hoy, cambiarMes, irHoy, esMesActual, proximo, resumen, redondo, quieto } = estudio, clave = `${mes.year}-${mes.month}`;
  const [sel, setSel] = useRecordado("edificio-sel", null), e = eventos.find((x) => x.id === sel) || eventos.find((x) => x.id === proximo?.id) || eventos[0] || null;
  // al cambiar de mes el edificio que se va se queda un momento, apagándose, mientras entra el de al lado
  const vivo = useRef(null), [sale, setSale] = useState(null), [lado, setLado] = useState(0);
  useLayoutEffect(() => {
    const a = vivo.current; vivo.current = { clave, mes, eventos, hoy }; if (!a || a.clave === clave || quieto) return undefined;
    const hacia = mes.year * 12 + mes.month > a.mes.year * 12 + a.mes.month ? 1 : -1; setLado(hacia); setSale({ ...a, lado: -hacia }); const x = setTimeout(() => setSale(null), 720); return () => clearTimeout(x);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave, quieto]);
  useLayoutEffect(() => { if (vivo.current) vivo.current.eventos = eventos; }, [eventos]);
  const pisos = Math.ceil((diaSemana(iso(mes.year, mes.month, 1)) + diasDelMes(mes.year, mes.month)) / 7), piso = e ? Math.floor((diaSemana(iso(mes.year, mes.month, 1)) + e.dia - 1) / 7) : pisos - 1;
  // cuando un evento queda pagado, se enciende todo su piso y hay fuegos artificiales
  const [fiesta, setFiesta] = useState(null), antes = useRef(null), id = e?.id, falta = e?.falta;
  useEffect(() => { const a = antes.current; antes.current = { id, falta }; if (quieto || !a || a.id !== id || !(a.falta > 0 && falta <= 0)) return undefined; setFiesta(piso); const x = setTimeout(() => setFiesta(null), 2600); return () => clearTimeout(x); }, [id, falta, piso, quieto]);
  return <>
    <header className="ed-marquesina"><div className="ed-ala"><small>{t("Cobrado", "Collected")}</small><b><Numero value={resumen.cobrado} format={redondo} /></b></div>
      <div className="ed-mes"><button type="button" onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><h2 data-testid="if-mes">{nombreMes} {mes.year}</h2><button type="button" onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button>{!esMesActual && <button type="button" className="ed-hoy" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}</div>
      <div className="ed-ala"><small>{t("Por cobrar", "To collect")}</small><b><Numero value={resumen.falta} format={redondo} /></b></div>
      <div className="ed-dias" aria-hidden="true">{dias.map((d) => <span key={d}>{d}</span>)}</div></header>
    <div className="ed-solar">{sale && <Fachada key={sale.clave} de={sale} estudio={estudio} copia lado={sale.lado} />}<Fachada key={clave} de={{ mes, eventos, hoy }} {...{ sel: e?.id, elegir: setSel, nueva, estudio, fiesta }} lado={sale ? lado : 0} /></div>
    <div className="ed-ascensor" aria-hidden="true" style={{ "--p": piso, "--n": pisos }}><div className="ed-esfera"><svg viewBox="0 0 100 58"><path d="M4 54a46 46 0 0 1 92 0z" className="ed-esf" />{Array.from({ length: pisos }, (_, i) => { const a = Math.PI * (0.12 + (0.76 * i) / Math.max(1, pisos - 1)); return <text key={i} x={50 - Math.cos(a) * 34} y={56 - Math.sin(a) * 34} textAnchor="middle">{i + 1}</text>; })}<path d="M50 54V28" className="ed-aguja" style={{ transform: `rotate(${-68.4 + (136.8 * piso) / Math.max(1, pisos - 1)}deg)` }} /><circle cx="50" cy="54" r="5" /></svg></div><div className="ed-hueco"><i className="ed-cable" /><i className="ed-carro"><span /></i></div></div>
    <div className="ed-aire" style={{ gridTemplateRows: `minmax(0, ${piso}fr) auto minmax(0, ${pisos - 1 - piso}fr)` }}>{e ? <Balcon key={e.id} {...{ e, estudio, abrir, elegir: setSel }} hermanos={eventos.filter((x) => x.dia === e.dia)} /> : <div className="ed-balcon ed-sin"><p>{t("Ninguna luz encendida", "No lights on")}</p><button type="button" className="ed-boton ed-lleno" onClick={() => nueva()}>{t("Agregar un evento", "Add an event")}</button></div>}</div>
    {fiesta !== null && <Fuegos />}
  </>;
}

/** El balcón del día elegido: la ventana abierta de par en par y, en el antepecho, los datos y el cobro. */
function Balcon({ e, hermanos, elegir, estudio, abrir }) {
  const { t, dinero, dias } = estudio, k = hermanos.findIndex((x) => x.id === e.id);
  return <article className="ed-balcon" data-estado={estadoDe(e)}>
    <div className="ed-ventanal"><div className="ed-luz"><Escena tipo={e.tipo} /><i className="ed-persiana" style={{ "--v": e.parte }} /></div><span className="ed-hojas" aria-hidden="true"><i /><i /></span></div>
    <div className="ed-baranda" aria-hidden="true" />
    <div className="ed-antepecho">
      <p className="ed-cuando">{dias[e.semana]} {e.dia}{e.hora && `, ${e.hora}`}<b>{cuando(e, t)}</b></p>
      <h3>{e.cliente}</h3>
      <p>{[e.tipoNombre, e.lugar, e.invitados ? t(`${e.invitados} invitados`, `${e.invitados} guests`) : "", e.paquete].filter(Boolean).join(", ")}</p>
      {e.equipo.length > 0 && <p>{t("Van", "Crew:")} {e.equipo.map((p) => p.nombre.split(" ")[0]).join(", ")}</p>}
      <div className="ed-cuentas"><span><small>{t("Pagó", "Paid")}</small><b><Numero value={e.pagado} format={dinero} /></b></span><span><small>{t("Debe", "Owes")}</small><b><Numero value={e.falta} format={dinero} /></b></span></div>
      <Cobro estudio={estudio} e={e} />
      <div className="ed-pie"><button type="button" className="ed-boton" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Entrar", "Go in")}</button>{hermanos.length > 1 && <span className="ed-paso"><button type="button" onClick={() => elegir(hermanos[(k + hermanos.length - 1) % hermanos.length].id)} aria-label={t("Evento anterior de ese día", "Previous event that day")}><ChevronLeft size={18} /></button>{k + 1}/{hermanos.length}<button type="button" onClick={() => elegir(hermanos[(k + 1) % hermanos.length].id)} aria-label={t("Evento siguiente de ese día", "Next event that day")}><ChevronRight size={18} /></button></span>}</div>
    </div>
  </article>;
}

/** El tablero de timbres del portal: un timbre por reserva; el aro se llena con lo cobrado. */
function Timbres({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(42), { t, dias, meses, redondo, dinero } = estudio, filas = l.resultados.slice(0, n), huecos = Math.max(0, Math.floor((window.innerHeight - 232) / 78) * Math.max(1, Math.floor((window.innerWidth - 94) / (Math.max(380, window.innerWidth * 0.2) + 22))) - filas.length);
  return <section className="ed-tablero"><header><h1>{t("Reservas", "Bookings")}</h1><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></header>
    <div className="ed-timbres">
      {filas.map((e, i) => <button key={e.id} type="button" className="ed-timbre" data-estado={estadoDe(e)} data-pasado={e.pasado || undefined} style={{ "--i": Math.min(i, 24), "--v": e.parte }} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${e.fecha.split("-").reverse().join("/")}` : t("sin fecha", "no date")} ${e.hora}, ${e.lugar}, ${e.estado === "Cancelado" ? t("cancelada", "cancelled") : e.falta > 0 ? t(`debe ${dinero(e.falta)}`, `owes ${dinero(e.falta)}`) : t("pagada", "paid")}`}>
        <span className="ed-bot" aria-hidden="true"><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19.500" className="ed-aro" /><circle cx="22" cy="22" r="19.500" className="ed-aro-v" pathLength="1" /></svg></span>
        <span className="ed-tarjeta"><span className="ed-fecha"><b>{e.fecha ? e.dia : "·"}</b>{e.fecha ? meses[+e.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase() : ""}</span><span className="ed-nombre"><b>{e.cliente}</b><small>{[e.tipoNombre, e.lugar].filter(Boolean).join(", ")}</small></span><span className="ed-debe">{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : e.falta > 0 ? redondo(e.falta) : t("Pagada", "Paid")}</span></span>
      </button>)}
      {l.resultados.length === 0 && <p className="ed-nada">{t("Nadie con ese nombre", "Nobody by that name")}</p>}
      {Array.from({ length: huecos }, (_, i) => <span key={`h${i}`} className="ed-timbre ed-libre" aria-hidden="true"><span className="ed-bot" /><span className="ed-tarjeta" /></span>)}
    </div>
    {l.resultados.length > n && <button type="button" className="ed-boton ed-mas" onClick={() => setN((x) => x + 42)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}
  </section>;
}
