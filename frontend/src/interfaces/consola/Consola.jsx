// Consola: una mesa de mezclas. Cada evento es un canal, el fader es lo cobrado y se sube para cobrar.
import "./consola.css";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Numero from "@/components/motion/Numero";
import { Marca } from "../Marco";
import { leerMonto, useRecordado } from "../useEstudio";
import { useLista } from "../base/listas";
import { Buscador, Cobro, Filtros, IrA, Nueva, useMenu } from "../base/piezas";
import { Cifron, Fader, Medidor, Perilla, Tornillos, useGolpe, Vumetro } from "./Mandos";
import { Amplificadores, Ecualizador, Lateral, Rack } from "./Paneles";
import { cuando, estadoDe, iniciales } from "./textos";

export default function Consola({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t } = estudio, menu = useMenu(estudio), clave = vista === "ficha" ? id : vista;
  // al cambiar de pantalla el módulo gira sobre su bisagra: hacia un lado si avanza en el menú y hacia el otro si vuelve
  const orden = vista === "ficha" ? 1.5 : menu.findIndex((m) => m.id === vista), antes = useRef({ clave: "", orden: -1, lado: 1 });
  if (antes.current.clave !== clave) antes.current = { clave, orden, lado: orden >= antes.current.orden ? 1 : -1 };
  return (
    <div className="co" data-testid="if-consola">
      <header className="co-puente"><Tornillos />
        <Marca className="co-marca" />
        <nav aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir} className={m.principal ? "co-nav" : "co-nav co-menor"}><i aria-hidden="true" />{m.nombre}</IrA>)}</nav>
        <Nueva nueva={nueva} estudio={estudio} className="co-tecla co-fuerte" />
      </header>
      <main className="co-hueco"><div className={`co-sala co-v-${vista}`} key={clave} data-lado={antes.current.lado}>
        {vista === "agenda" && <Mesa {...{ estudio, abrir, nueva }} />}
        {vista === "lista" && <Conexiones {...{ estudio, abrir }} />}
        {vista === "ficha" && <Rack key={id} {...{ id, estudio, ir }} />}
        {vista === "equipo" && <Amplificadores {...{ estudio, abrir }} />}
        {vista === "metas" && <Ecualizador {...{ estudio }} />}
        {pagina && <Lateral {...{ vista, secciones, estudio }} nombre={menu.find((m) => m.id === vista)?.nombre} />}
        {pagina && <div className="co-mod co-pagina"><div className="co-rollo">{pagina}</div></div>}
      </div></main>
    </div>
  );
}

function Mesa({ estudio, abrir, nueva }) {
  const { t, eventos, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, redondo, quieto, todos, meses } = estudio, clave = `${mes.year}-${mes.month}`;
  const [sel, setSel] = useRecordado("consola-sel", null), [prop, setProp] = useState(null), banco = useRef(null);
  const e = eventos.find((x) => x.id === sel) || eventos.find((x) => x.id === proximo?.id) || eventos[0] || null;
  // cambio de mes: los faders bajan a cero y luego suben solos a su sitio
  const [escena, setEscena] = useState(quieto ? clave : ""), baja = !quieto && escena !== clave;
  useEffect(() => { if (escena === clave) return undefined; const x = setTimeout(() => setEscena(clave), escena ? 300 : 140); return () => clearTimeout(x); }, [escena, clave]);
  // los canales que faltan para llenar la mesa quedan libres
  const [caben, setCaben] = useState(() => Math.max(1, Math.floor((window.innerWidth - 390) / 138)));
  useEffect(() => {
    const b = banco.current, o = new ResizeObserver(() => setCaben(Math.max(1, Math.floor(b.clientWidth / 138)))); o.observe(b);
    const rueda = (x) => { if (b.scrollWidth > b.clientWidth && Math.abs(x.deltaY) > Math.abs(x.deltaX)) { b.scrollLeft += x.deltaY; x.preventDefault(); } }; b.addEventListener("wheel", rueda, { passive: false });
    return () => { o.disconnect(); b.removeEventListener("wheel", rueda); };
  }, []);
  useEffect(() => { const b = banco.current, c = b.querySelector("[data-elegido]"); if (c && (c.offsetLeft < b.scrollLeft || c.offsetLeft + c.offsetWidth > b.scrollLeft + b.clientWidth)) b.scrollTo({ left: c.offsetLeft - b.clientWidth / 2 + c.offsetWidth / 2, behavior: quieto ? "auto" : "smooth" }); }, [e?.id, clave, quieto]);
  const siguen = todos.filter((x) => x.dias > 0 && x.id !== e?.id).slice(0, 7);          // solo se ve en ventanas altas
  const elegir = (x) => { if (x !== e?.id) { setSel(x); setProp(null); } }, suma = prop?.id === e?.id ? prop?.m || 0 : 0;
  return <>
    <div className="co-banco" ref={banco} role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)} data-baja={baja || undefined}>
      {eventos.map((x, i) => <Canal key={i} {...{ e: x, i, estudio, abrir, elegir }} elegido={x.id === e?.id} suma={x.id === e?.id ? suma : 0} proponer={(m) => setProp({ id: x.id, m })} />)}
      {Array.from({ length: Math.max(0, caben - eventos.length) }, (_, i) => <div key={`l${i}`} className="co-canal co-libre"><button type="button" onClick={() => nueva()} aria-label={t("Canal libre: nueva reserva", "Free channel: new booking")} tabIndex={i ? -1 : 0}><Plus size={20} /></button><div className="co-gira"><Perilla /></div><div className="co-gente" /><div className="co-fader" style={{ "--v": 0 }} aria-hidden="true"><span className="co-escala"><b>100</b><b>50</b><b>0</b></span><span className="co-ranura" /><Medidor v={0} /><span className="co-tapa" /></div><div className="co-pie" /></div>)}
    </div>
    <aside className="co-mod co-maestra"><Tornillos />
      <div className="co-mes"><div className="co-lcd"><h2 data-testid="if-mes">{nombreMes} {mes.year}</h2><Cifron valor={resumen.total} formato={redondo} /><span>{resumen.n === 1 ? t("1 evento", "1 event") : t(`${resumen.n} eventos`, `${resumen.n} events`)}</span></div>
        <div className="co-selector"><Perilla naranja v={mes.month / 11} n={12} tam={96} /><button type="button" className="co-tecla" onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft size={18} /></button><button type="button" className="co-tecla" onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight size={18} /></button></div></div>
      {!esMesActual && <button type="button" className="co-tecla co-hoy" onClick={irHoy} data-testid="if-hoy"><i aria-hidden="true" />{t("Volver a hoy", "Back to today")}</button>}
      <div className="co-vus"><Vumetro v={baja || !resumen.total ? 0 : resumen.cobrado / resumen.total} quieto={quieto}><small>{t("Cobrado", "Collected")}</small><b><Numero value={resumen.cobrado} format={redondo} /></b></Vumetro><Vumetro v={baja || !resumen.total ? 0 : resumen.falta / resumen.total} quieto={quieto} alto="mal"><small>{t("Por cobrar", "To collect")}</small><b><Numero value={resumen.falta} format={redondo} /></b></Vumetro></div>
      {siguen.length > 0 && <div className="co-lcd co-siguen"><h3>{t("Siguen", "Next up")}</h3>{siguen.map((x) => <button key={x.id} type="button" onClick={() => abrir(x.id)}><b>{x.dia} {meses[+x.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase()}</b><span>{x.cliente}</span><span>{x.falta > 0 ? redondo(x.falta) : t("Pagado", "Paid")}</span></button>)}</div>}
      {e ? <Detalle key={e.id} {...{ e, estudio, abrir, prop, setProp }} /> : <button type="button" className="co-sin" onClick={() => nueva()}>{t("Mesa libre. Agrega un evento.", "Empty desk. Add an event.")}</button>}
    </aside></>;
}

function Canal({ e, i, elegido, elegir, suma, proponer, estudio, abrir }) {
  const { t, dias, dinero, redondo, alternarPago, quieto } = estudio, g = useGolpe(e, quieto), gente = e.equipo.length > 6 ? e.equipo.slice(0, 5) : e.equipo, estado = estadoDe(e);
  return <article className="co-canal" data-elegido={elegido || undefined} data-pasado={e.pasado || undefined} data-estado={estado} data-entra={g ? "" : undefined} style={{ "--i": Math.min(i, 11) }}>
    <button type="button" className="co-rotulo" aria-pressed={elegido} onClick={() => (elegido ? abrir(e.id) : elegir(e.id))} data-testid={`ev-${e.id}`} aria-label={`${e.cliente}, ${e.tipoNombre}, ${dias[e.semana]} ${e.dia} ${e.hora}, ${cuando(e, t)}, ${t(`debe ${dinero(e.falta)}`, `owes ${dinero(e.falta)}`)}`}>
      <span className="co-lcd">{g ? <b className="co-suma">+{redondo(g.suma)}</b> : <><b>{e.dia}</b><span>{dias[e.semana].slice(0, 3)}<br />{e.hora}</span></>}</span><span className="co-cinta"><span>{e.cliente}</span></span>
    </button>
    <div className="co-gira"><Perilla v={e.pasado ? 0 : Math.max(0.04, e.dias / 30)} vuelta={g?.lleno} /><span>{cuando(e, t)}</span></div>
    <div className="co-gente">{gente.map((p) => <button key={p.id} type="button" aria-pressed={p.pagado} onClick={() => alternarPago(e.id, p.id)} title={`${p.nombre}, ${dinero(p.pago)}`} aria-label={t(`${p.nombre}: pagado`, `${p.nombre}: paid`)}>{iniciales(p.nombre)}</button>)}{gente.length < e.equipo.length && <button type="button" onClick={() => abrir(e.id)} aria-label={t("Ver todo el equipo", "See the whole crew")}>+{e.equipo.length - 5}</button>}</div>
    <Fader e={e} propuesta={suma} tocar={() => elegir(e.id)} proponer={proponer} estudio={estudio} />
    <div className="co-pie"><i aria-hidden="true" /><span>{e.falta > 0 ? t("Debe", "Owes") : t("Pagado", "Paid")}</span><b>{redondo(e.falta > 0 ? e.falta : e.total)}</b></div>
  </article>;
}

function Detalle({ e, estudio, abrir, prop, setProp }) {
  const { t, dinero } = estudio, caja = useRef(null), mia = prop?.id === e.id ? prop : null;
  // el fader rellena el monto; escribirlo también mueve el fader
  useEffect(() => { const i = caja.current?.querySelector("input"); if (!i || !mia || mia.escrito) return; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(i, mia.m ? String(mia.m) : ""); i.dispatchEvent(new Event("input", { bubbles: true })); }, [mia]);
  const escribe = (m) => setProp({ id: e.id, m: Number.isFinite(m) ? Math.min(m, e.falta) : 0, escrito: true });
  return <div className="co-detalle">
    <h3 className="co-cinta"><span>{e.cliente}</span></h3>
    <dl><dt>{e.tipoNombre}</dt><dd>{[e.hora, e.lugar].filter(Boolean).join(", ") || t("Sin lugar todavía", "No venue yet")}</dd>{(e.invitados > 0 || e.paquete) && <><dt>{t("Invitados", "Guests")}</dt><dd>{[e.invitados || "", e.paquete].filter(Boolean).join(", ")}</dd></>}{e.equipo.length > 0 && <><dt>{t("Equipo", "Team")}</dt><dd>{e.equipo.map((p) => p.nombre.split(" ")[0]).join(", ")}</dd></>}</dl>
    <div className="co-cuentas"><span><small>{t("Pagó", "Paid")}</small><b><Numero value={e.pagado} format={dinero} /></b></span><span><small>{t("Debe", "Owes")}</small><b><Numero value={e.falta} format={dinero} /></b></span></div>
    <div className="co-cobro" ref={caja} data-lista={mia?.m > 0 || undefined} onInput={(x) => escribe(leerMonto(x.target.value))} onClick={(x) => x.target.closest(".b-todo") && escribe(e.falta)}><Cobro estudio={estudio} e={e} al={() => setProp(null)} /></div>
    <button type="button" className="co-tecla" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir módulo", "Open module")}</button>
  </div>;
}

/** Panel de conexiones: cada reserva es una fila con su cable puesto en la toma de su estado. */
function Conexiones({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(40), { t, dias, redondo, dinero } = estudio, filas = l.resultados.slice(0, n), tomas = [t("Por cobrar", "To collect"), t("Pagada", "Paid"), t("Cancelada", "Cancelled")];
  return <section className="co-mod co-patch"><Tornillos />
    <header><h1>{t("Reservas", "Bookings")}</h1><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></header>
    <div className="co-tablero">
      <div className="co-linea co-cabeza" aria-hidden="true"><span>{t("Fecha", "Date")}</span><span>{t("Hora", "Time")}</span><span>{t("Cliente", "Client")}</span><span>{t("Tipo", "Type")}</span><span>{t("Lugar", "Venue")}</span><span>{t("Cobrado", "Collected")}</span><span>{t("Debe", "Owes")}</span><span className="co-tomas"><i /><i>{tomas[0]}</i><i>{tomas[1]}</i><i>{tomas[2]}</i></span></div>
      {filas.map((e, i) => { const k = e.estado === "Cancelado" ? 3 : e.falta <= 0 ? 2 : 1, x = 37 + k * 74, cae = 24 + k * 7;
        return <button key={e.id} type="button" className="co-linea" data-estado={estadoDe(e)} data-pasado={e.pasado || undefined} style={{ "--i": Math.min(i, 14) }} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha.split("-").reverse().join("/")} ${e.hora}, ${tomas[k - 1]}, ${t(`debe ${dinero(e.falta)}`, `owes ${dinero(e.falta)}`)}`}>
          <span className="co-lcd">{e.fecha ? `${dias[e.semana].slice(0, 3)} ${e.fecha.slice(8, 10)}/${e.fecha.slice(5, 7)}` : t("Sin fecha", "No date")}</span><span>{e.hora}</span><span className="co-cinta"><span>{e.cliente}</span></span><span>{e.tipoNombre}</span><span>{e.lugar}</span><Medidor v={e.parte} echado /><b>{k === 1 ? redondo(e.falta) : ""}</b>
          <span className="co-tomas" aria-hidden="true"><i className="co-jack" /><i className="co-jack" /><i className="co-jack" /><i className="co-jack" /><svg viewBox="0 0 296 46"><path d={`M37 23C41 ${23 + cae},${x - 24} ${23 + cae},${x} 23`} className="co-c1" pathLength="1" /><path d={`M37 23C41 ${23 + cae},${x - 24} ${23 + cae},${x} 23`} className="co-c2" pathLength="1" /></svg></span>
        </button>; })}
      {l.resultados.length === 0 ? <p className="co-nada">{t("Nada con ese filtro", "Nothing matches")}</p> : l.resultados.length > n && <button type="button" className="co-tecla co-mas" onClick={() => setN((x) => x + 40)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}
      <div className="co-relleno" aria-hidden="true" />
    </div>
  </section>;
}
