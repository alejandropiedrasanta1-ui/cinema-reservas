// Salidas: la agenda es el tablero de un aeropuerto, cada reserva un pase de abordar y las metas, un despegue.
import "./salidas.css";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pencil, Plane, Trash2 } from "lucide-react";
import { Marca } from "../Marco";
import { useRecordado } from "../useEstudio";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import Paletas from "./Paletas";

const dosCifras = (n) => String(n).padStart(2, "0");
const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : t("Ya salió", "Departed"));
const estadoDe = (e, t) => (e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : e.falta <= 0 ? t("Pagado", "Paid") : t("Por cobrar", "To collect"));

export default function Salidas({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto } = estudio, menu = useMenu(estudio), letras = "ABCDEFGH", aqui = menu.find((m) => m.id === (vista === "ficha" ? "lista" : vista));
  // al cambiar de sala, las lamas del tablero dan la vuelta de arriba abajo
  const [lamas, setLamas] = useState(0), primera = useRef(true);
  useEffect(() => { if (primera.current) { primera.current = false; return undefined; } if (quieto) return undefined; setLamas((n) => n + 1); const x = setTimeout(() => setLamas(0), 620); return () => clearTimeout(x); }, [vista, id, quieto]);
  return (
    <div className="sa" data-testid="if-salidas">
      <aside className="sa-poste">
        <Marca className="sa-marca" />
        <nav aria-label={t("Pantallas", "Screens")}>{menu.map((m, i) => <IrA key={m.id} m={m} vista={vista} ir={ir} className={m.principal ? "sa-puerta" : "sa-puerta sa-chica"}><b aria-hidden="true">{letras[i]}</b><span>{m.nombre}</span><ArrowUpRight aria-hidden="true" /></IrA>)}</nav>
        <Nueva nueva={nueva} estudio={estudio} className="sa-nueva" />
      </aside>
      <main className="sa-sala" key={vista === "ficha" ? id : vista}>
        {vista !== "ficha" && <h1 className="sa-titulo"><Plane aria-hidden="true" />{aqui?.nombre}</h1>}
        {vista === "agenda" && <Agenda {...{ estudio, abrir, nueva }} />}
        {vista === "lista" && <Lista {...{ estudio, abrir }} />}
        {vista === "ficha" && <Pase key={id} {...{ id, estudio, ir }} />}
        {vista === "equipo" && <Mostradores {...{ estudio, abrir }} />}
        {vista === "metas" && <Despegue {...{ estudio }} />}
        {vista === "ajustes" && <div className="sa-carteles" role="tablist">{secciones.lista.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={secciones.activa === s.id} onClick={() => secciones.elegir(s.id)} data-testid={`pestana-${s.id}`}><b aria-hidden="true">{i + 1}</b>{s.titulo}</button>)}</div>}
        {pagina && <div className="sa-pagina">{pagina}</div>}
      </main>
      {lamas > 0 && <div className="sa-lamas" key={lamas} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} style={{ "--i": i }} />)}</div>}
    </div>
  );
}

function Tablero({ filas, estudio, elegido, elegir, pie, nombre }) {
  const { t, dias, quieto } = estudio;
  return (
    <div className="sa-tablero" role="group" aria-label={nombre}>
      <div className="sa-cab" aria-hidden="true">{[["Fecha", "Date"], ["Hora", "Time"], ["Cliente", "Client"], ["Lugar", "Venue"], ["Salida", "Leaves"], ["Estado", "Status"]].map(([a, b]) => <span key={a}>{t(a, b)}</span>)}</div>
      {filas.map((e, i) => <button key={e.id} type="button" className="sa-fila" data-pasado={e.pasado || undefined} aria-pressed={elegido === undefined ? undefined : elegido === e.id} onClick={() => elegir(e)} data-testid={elegido === undefined ? `fila-${e.id}` : `ev-${e.id}`}
        aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${e.fecha.split("-").reverse().join("/")}` : t("sin fecha", "no date")} ${e.hora}, ${cuando(e, t)}, ${estadoDe(e, t)}`}>
        <Paletas texto={e.fecha ? `${dias[e.semana].slice(0, 3)} ${dosCifras(e.dia)}` : "—"} n={6} fila={i} quieto={quieto} /><Paletas texto={e.hora || "--:--"} n={5} fila={i} quieto={quieto} className="sa-ama" />
        <Paletas texto={e.cliente} n={19} fila={i} quieto={quieto} /><Paletas texto={e.lugar || "—"} n={15} fila={i} quieto={quieto} className="sa-lugar" /><Paletas texto={cuando(e, t)} n={11} fila={i} quieto={quieto} className="sa-ama" />
        <span className="sa-estado" data-pagado={e.falta <= 0 || undefined}><Paletas texto={estadoDe(e, t)} n={10} fila={i} quieto={quieto} /></span></button>)}
      {filas.length > 0 && filas.length < 9 && Array.from({ length: 9 - filas.length }, (_, i) => <div key={`v${i}`} className="sa-fila sa-libre" aria-hidden="true">{[6, 5, 19, 15, 11, 10].map((n) => <Paletas key={n} texto="" n={n} quieto />)}</div>)}
      {pie}
    </div>
  );
}

function Agenda({ estudio, abrir, nueva }) {
  const { t, eventos, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, dinero, redondo } = estudio, [sel, setSel] = useRecordado("salidas-sel", null), [corte, setCorte] = useState(0);
  const e = eventos.find((x) => x.id === sel) || eventos.find((x) => x.id === proximo?.id) || eventos[0] || null;
  return <>
    <div className="sa-mando"><button type="button" onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><h2 data-testid="if-mes">{nombreMes} {mes.year}</h2><button type="button" onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button>{!esMesActual && <button type="button" className="sa-hoy" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}
      <p><b>{redondo(resumen.cobrado)}</b> {t("cobrado", "collected")}<b>{redondo(resumen.falta)}</b> {t("por cobrar", "to collect")}</p></div>
    <Tablero filas={eventos} estudio={estudio} elegido={e?.id ?? null} elegir={(x) => (x.id === e?.id ? abrir(x.id) : setSel(x.id))} nombre={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)} pie={!eventos.length && <button type="button" className="sa-vacio" onClick={() => nueva()}>{t("Sin salidas. Agrega la primera.", "No departures. Add the first one.")}</button>} />
    {e && <article className="sa-mini" key={e.id} data-corte={corte || undefined}>
      <div className="sa-mini-a"><small>{e.tipoNombre}</small><h3>{e.cliente}</h3><p>{[e.lugar, e.invitados ? t(`${e.invitados} invitados`, `${e.invitados} guests`) : "", e.paquete].filter(Boolean).join(", ") || t("Sin lugar todavía", "No venue yet")}</p>{e.equipo.length > 0 && <p>{t("Van", "Crew:")} {e.equipo.map((p) => p.nombre.split(" ")[0]).join(", ")}</p>}</div>
      <div className="sa-mini-b"><span><small>{t("Pagó", "Paid")}</small><b>{dinero(e.pagado)}</b></span><span><small>{t("Debe", "Owes")}</small><b>{dinero(e.falta)}</b></span></div>
      <div className="sa-talon"><Cobro estudio={estudio} e={e} al={() => { setCorte((n) => n + 1); setTimeout(() => setCorte(0), 700); }} /><button type="button" className="sa-abrir" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir pase", "Open pass")}</button></div>
    </article>}
  </>;
}

function Lista({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(40), { t } = estudio;
  return <><div className="sa-mando sa-busca"><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></div>
    <Tablero filas={l.resultados.slice(0, n)} estudio={estudio} elegir={(e) => abrir(e.id)} nombre={t("Reservas", "Bookings")} pie={l.resultados.length === 0 ? <p className="sa-vacio">{t("Nada con ese filtro", "Nothing matches")}</p> : l.resultados.length > n && <button type="button" className="sa-vacio" onClick={() => setN((x) => x + 40)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>} /></>;
}

function Pase({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero, dias, meses } = estudio, e = f.e;
  if (!e) return <SinFicha f={f} estudio={estudio} ir={ir} className="sa-nada" />;
  return <div className="sa-ficha" data-testid="ficha">
    <header className="sa-ficha-cab"><button type="button" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><h1>{e.cliente}</h1><Guardar f={f} estudio={estudio} className="sa-guardar" /></header>
    <article className="sa-pase" data-pagado={e.falta <= 0 || undefined}>
      <div className="sa-pase-a"><div className="sa-pase-tira"><Plane aria-hidden="true" /><b>{e.tipoNombre}</b><span>{e.fecha ? `${dias[e.semana]} ${e.dia} ${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}` : t("Sin fecha", "No date")}</span><em>{cuando(e, t)}</em></div>
        <div className="sa-campos">{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</div></div>
      <div className="sa-pase-b"><small>{e.falta > 0 ? t("Debe", "Owes") : t("Pagado", "Paid")}</small><strong>{dinero(e.falta > 0 ? e.falta : e.total)}</strong><div className="sa-via"><i style={{ "--v": e.parte }} /><Plane aria-hidden="true" style={{ "--v": e.parte }} /></div><p>{dinero(e.pagado)} {t("de", "of")} {dinero(e.total)}</p>
        <Cobro estudio={estudio} e={e} /><p className="sa-queda">{t("Te queda", "You keep")} <b>{dinero(f.queda)}</b></p><div className="sa-barras" aria-hidden="true" />{e.falta <= 0 && e.total > 0 && <span className="sa-sello" aria-hidden="true">{t("Pagado", "Paid")}</span>}</div>
    </article>
    <Acciones f={f} estudio={estudio} className="sa-acciones" /><Mensaje f={f} estudio={estudio} className="sa-acciones" />
    <section className="sa-bloque"><h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} /></section>
    <section className="sa-bloque"><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></section>
    <section className="sa-bloque sa-ancho"><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></section>
  </div>;
}

function Mostradores({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, pagarEquipo, todos, quieto } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null);
  return <><div className="sa-mando"><h2>{debeEquipo > 0 ? t(`Debes ${dinero(debeEquipo)}`, `You owe ${dinero(debeEquipo)}`) : t("Equipo al día", "All paid")}</h2>{debeEquipo > 0 && <button type="button" className="sa-hoy" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="sa-hoy" onClick={s.nuevo} data-testid="socio-nuevo">{t("Agregar a alguien", "Add someone")}</button></div>
    <div className="sa-mostradores" data-pocos={equipo.length < 5 || undefined}>{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)); return <article key={p.id} data-testid={`socio-${p.id}`} style={{ "--i": i }}>
      <header><b aria-hidden="true">{dosCifras(i + 1)}</b>{p.foto && <img src={p.foto} alt="" />}<h3>{p.nombre}<small>{p.rol}</small></h3><span><button type="button" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={16} /></button><button type="button" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={16} /></button></span></header>
      <div className="sa-monitor"><small>{t("Le debes", "You owe")}</small><Paletas texto={dinero(p.debe)} n={12} fila={i} quieto={quieto} className="sa-ama" /><p>{t(`${p.eventos} eventos, ${dinero(p.pagado)} pagados`, `${p.eventos} events, ${dinero(p.pagado)} paid`)}</p>
        {ver !== p.id && <div className="sa-salen">{suyos.filter((e) => !e.pasado).slice(0, 3).map((e, k) => <button key={e.id} type="button" onClick={() => abrir(e.id)}><Paletas texto={`${dosCifras(e.dia)}/${e.fecha.slice(5, 7)}`} n={5} fila={i + k} quieto={quieto} className="sa-ama" /><Paletas texto={e.cliente} n={17} fila={i + k} quieto={quieto} /></button>)}</div>}</div>
      <footer>{p.debe > 0 && <button type="button" className="sa-paga" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}<Asignar estudio={estudio} socio={p} />{suyos.length > 0 && <button type="button" onClick={() => setVer(ver === p.id ? null : p.id)} aria-expanded={ver === p.id} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}</footer>
      {ver === p.id && <ul>{suyos.slice(0, 30).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{e.fecha.split("-").reverse().join("/")} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>}
    </article>; })}</div>{!equipo.length && <button type="button" className="sa-vacio" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button>}{s.formulario}</>;
}

function Despegue({ estudio }) {
  const m = useMetas(estudio), { t, dinero, redondo } = estudio, p = Math.min(1, m.parte), X = 60 + p * 860, Y = 268 - Math.pow(p, 1.7) * 210;
  const curva = Array.from({ length: 41 }, (_, i) => { const q = i / 40; return `${i ? "L" : "M"}${(60 + q * 860).toFixed(1)} ${(268 - Math.pow(q, 1.7) * 210).toFixed(1)}`; }).join(""), giro = -Math.atan2(1.7 * Math.pow(Math.max(p, .02), .7) * 210, 860) * 57.3;
  return <><div className="sa-mando"><button type="button" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><h2 data-testid="meta-year">{m.year}</h2><button type="button" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button><span className="b-alcance">{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</span></div>
    <section className="sa-cielo" key={`${m.year}${m.tipo}`}><div><small>{m.gastos ? t("Gastado este año", "Spent this year") : t(`Va el ${Math.round(m.parte * 100)} %`, `${Math.round(m.parte * 100)}% there`)}</small><strong>{redondo(m.va)}</strong>{!m.gastos && <p>{t("de", "of")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" />{m.anual > 0 && m.falta > 0 && <>, {t("faltan", "left:")} {redondo(m.falta)}</>}</p>}</div>
      {!m.gastos && <svg viewBox="0 0 980 300" aria-hidden="true"><path d="M0 270H980" className="sa-pista" /><path d={curva} className="sa-ruta" /><path d={curva} className="sa-vuelo" pathLength="1" style={{ "--v": p }} /><g className="sa-avion" style={{ transform: `translate(${X}px,${Y}px) rotate(${giro}deg)` }}><path d="M-46 4c-6-6-10-16-9-18l8 1 9 9 26-2-20-24 9 1 30 22 16-1c12 0 18 5 18 8s-6 7-18 7l-62 1z" /></g></svg>}</section>
    <div className="sa-meses">{m.meses.map((x) => <div key={x.mes} className="b-angosta" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--v": Math.min(1, x.parte), "--i": x.mes }}><span aria-hidden="true"><i /></span><b>{x.nombre.slice(0, 3)}</b><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} vacio="—" al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</div>)}</div></>;
}
