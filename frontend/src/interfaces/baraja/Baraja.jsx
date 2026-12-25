// Baraja: una mesa de juego vista desde arriba. Cada evento es una carta; lo cobrado, su filo dorado y una pila de fichas.
import "./baraja.css";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Marca } from "../Marco";
import { useRecordado } from "../useEstudio";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import { Esquinas, esRojo, Fichas, Figura, Filo, Naipe, Palo, paloDeRol, Puntos, useGolpe, useMedida, useReparto } from "./Carta";

const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : t("Ya pasó", "Past"));
const alReves = (f) => f.split("-").reverse().join("/"), primero = (n) => n.split(" ")[0], inicial = (n) => (n.trim()[0] || "?").toUpperCase();
const comoCarta = (p) => ({ id: p.id, palo: paloDeRol(p.rol), equipo: [], parte: p.debe + p.pagado > 0 ? p.pagado / (p.debe + p.pagado) : 0, falta: 1, total: 1 });

export default function Baraja({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t } = estudio, menu = useMenu(estudio), aqui = menu.find((m) => m.id === vista);
  return (
    <div className="bj" data-testid="if-baraja"><div className="bj-pano">
      <header className="bj-riel"><Marca className="bj-marca" />
        <nav aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir} title={m.nombre} className={m.principal ? "bj-pestana" : "bj-pestana bj-menor"}>{m.Icono && <m.Icono size={19} aria-hidden="true" />}<span>{m.nombre}</span></IrA>)}</nav>
        <Nueva nueva={nueva} estudio={estudio} className="bj-mazo"><Plus size={19} strokeWidth={3} aria-hidden="true" /><span>{t("Nueva reserva", "New booking")}</span></Nueva></header>
      {vista === "agenda" && <Agenda {...{ estudio, abrir, nueva }} />}
      {vista === "lista" && <Solitario {...{ estudio, abrir, nueva }} />}
      {vista === "ficha" && <Ficha key={id} {...{ id, estudio, ir }} />}
      {vista === "equipo" && <Puestos {...{ estudio, abrir }} />}
      {vista === "metas" && <Escalera {...{ estudio }} />}
      {pagina && <Caja key={vista} {...{ estudio, pagina, vista, aqui, secciones }} />}
      <div className="bj-aire" aria-hidden="true" />
    </div></div>
  );
}

// ── agenda: la mano abierta abajo, la elegida en el centro y sus fichas al lado ──
function Agenda({ estudio, abrir, nueva }) {
  const { t, quieto, eventos, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, dinero, redondo, dias } = estudio, [sel, setSel] = useRecordado("baraja-sel", null);
  const clave = `${mes.year}-${mes.month}`, [puesta, setPuesta] = useState({ clave, eventos }), [fase, setFase] = useState("");
  const sala = useRef(null), carta = useRef(null), sitios = useRef({}), antes = useRef(null), [w, h] = useMedida(sala);
  useReparto(sala, quieto);
  // al cambiar de mes: se recoge la mano, se baraja y se reparte la nueva
  useEffect(() => {
    if (puesta.clave === clave) return undefined;
    if (quieto) { setPuesta({ clave, eventos }); return undefined; }
    setFase("recoge"); const a = setTimeout(() => setFase("baraja"), 190), b = setTimeout(() => { setFase(""); setPuesta({ clave, eventos }); }, 450);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [clave, quieto]);      // eslint-disable-line react-hooks/exhaustive-deps
  const mano = puesta.clave === clave ? eventos : puesta.eventos, n = mano.length, e = fase === "baraja" ? null : mano.find((x) => x.id === sel) || mano.find((x) => x.id === proximo?.id) || mano[0] || null;
  const lluvia = useGolpe(e, quieto, carta);
  // la elegida vuela de su sitio en la mano al centro y se voltea; la anterior vuelve a su sitio
  const eid = e?.id;
  useLayoutEffect(() => {
    const viejo = antes.current; antes.current = eid; const el = carta.current, s = sitios.current[eid]; if (quieto || !el || !s || fase || viejo === eid) return;
    const b = el.getBoundingClientRect(), vuela = (q, de, giro, a) => { const r = q.getBoundingClientRect(); return `perspective(1500px) translate(${de * (r.left + r.width / 2 - b.left - b.width / 2)}px, ${de * (r.top + r.height / 2 - b.top - b.height / 2)}px) scale(${a}) rotateY(${giro}deg)`; }, k = s.offsetWidth / b.width;
    el.animate([{ transform: vuela(s, 1, -180, k) }, { transform: vuela(s, .42, -150, (k + 1.12) / 2), offset: .42 }, { transform: "perspective(1500px) translate(0px, 0px) scale(1) rotateY(0deg)" }], { duration: 600, delay: viejo ? 0 : 60, easing: "cubic-bezier(.4, 0, .15, 1)", fill: "backwards" });
    const v = viejo && sitios.current[viejo]; if (v) v.firstElementChild.animate([{ transform: vuela(v, -1, 100, 1 / k) }, { transform: "perspective(1500px) translate(0px, 0px) scale(1) rotateY(0deg)" }], { duration: 460, easing: "cubic-bezier(.65, 0, .35, 1)" });
  }, [eid, fase, quieto]);
  const cw = Math.round(Math.max(112, Math.min(w * .125, h * .232, 260))), paso = n > 1 ? Math.min(cw * .93, (w - cw - 84) / (n - 1)) : 0, R = w * 2.7 || 1, ve = Math.round(cw * 1.02);
  const flechas = (x) => { const i = mano.findIndex((q) => sitios.current[q.id] === x.target), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[x.key]; if (j === undefined || i < 0) return; x.preventDefault(); sitios.current[mano[Math.max(0, Math.min(n - 1, j))].id].focus(); };
  return (
    <main className="bj-agenda" ref={sala} data-fase={fase || undefined} style={{ "--cw": `${cw}px`, "--ve": `${ve}px`, "--push": `${Math.max(0, Math.round(cw * .84 - paso))}px` }}>
      <h1 className="sr-only">{t("Agenda", "Calendar")}</h1><i className="bj-raya" aria-hidden="true" />
      <section className="bj-mes"><div className="bj-pasa"><button type="button" onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><button type="button" onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button>{!esMesActual && <button type="button" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}</div>
        <h2 data-testid="if-mes" key={clave}>{nombreMes} <small>{mes.year}</small></h2>
        <p><b>{redondo(resumen.cobrado)}</b>{t("cobrado", "collected")}</p><p><b>{redondo(resumen.falta)}</b>{t("por cobrar", "to collect")}</p></section>
      <div className="bj-centro">{e ? <article className="bj-mesa" key={e.id} ref={carta} data-listo={(e.falta <= 0 && e.total > 0) || undefined}>
        <span className="bj-frente" aria-hidden="true"><Naipe e={e} cinta={e.cliente} /></span>
        <div className="bj-reves" data-rojo={esRojo(e) || undefined}><header><span aria-hidden="true"><b>{e.dia}</b><Palo de={e} /></span><p><b>{e.tipoNombre}</b>{[`${dias[e.semana]} ${e.dia}`, e.hora].filter(Boolean).join(", ")}</p><em>{cuando(e, t)}</em></header>
          <h3>{e.cliente}</h3><p className="bj-corta">{[e.lugar, e.invitados ? t(`${e.invitados} invitados`, `${e.invitados} guests`) : "", e.paquete].filter(Boolean).join(", ")}</p>
          {e.equipo.length > 0 && <div className="bj-van"><span aria-hidden="true">{e.equipo.slice(0, 5).map((p) => <i key={p.id} data-pagado={p.pagado || undefined}>{inicial(p.nombre)}</i>)}</span><p>{e.equipo.map((p) => primero(p.nombre)).join(", ")}</p></div>}
          <svg className="bj-busto" viewBox="50 26 150 148" aria-hidden="true"><Figura e={e} /></svg>
          <div className="bj-debe"><small>{e.falta > 0 ? t("Debe", "Owes") : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")}</small><strong>{dinero(e.falta > 0 ? e.falta : e.total)}</strong></div>
          <Cobro estudio={estudio} e={e} /><button type="button" className="bj-abrir" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir reserva", "Open booking")}</button></div>
        <svg className="bj-canto" viewBox="0 0 250 350" preserveAspectRatio="none" aria-hidden="true"><Filo v={e.total > 0 ? e.parte : 0} /></svg>
      </article> : fase === "baraja" ? <div className="bj-mezcla" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ "--i": i, "--l": i % 2 ? 1 : -1 }} />)}</div> : <button type="button" className="bj-hueca" onClick={() => nueva()}><Plus size={34} aria-hidden="true" />{t("Sin eventos", "No events")}</button>}</div>
      <section className="bj-apuesta">{e && <><Fichas key={e.id} v={e.total > 0 ? e.parte : 0} />{lluvia > 0 && <span className="bj-lluvia" key={lluvia} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} className={`bj-f${i % 3}`} style={{ "--i": i, "--a": `${(i * 53) % 90 - 45}px` }} />)}</span>}<p><small>{t("Pagó", "Paid")}</small><b>{dinero(e.pagado)}</b></p><p><small>{t("Total", "Total")}</small><b>{dinero(e.total)}</b></p></>}</section>
      <div className="bj-mano" role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)} onKeyDown={flechas} key={puesta.clave}>{w > 0 && !n && !fase && [-2, -1, 0, 1, 2].map((i) => <i key={i} className="bj-sitio" aria-hidden="true" style={{ "--x": `${i * cw * .93}px`, "--y": `${((i * cw * .93) ** 2 / (2 * R)).toFixed(1)}px`, "--g": `${(((i * cw * .93) / R) * 57.3).toFixed(2)}deg` }} />)}{w > 0 && mano.map((x, i) => { const px = (i - (n - 1) / 2) * paso; return <button key={x.id} ref={(q) => { if (q) sitios.current[x.id] = q; else delete sitios.current[x.id]; }} type="button" className="bj-sitio" aria-pressed={x.id === eid} tabIndex={x.id === eid || (!e && !i) ? 0 : -1} data-testid={`ev-${x.id}`} onClick={() => (x.id === eid ? abrir(x.id) : setSel(x.id))}
        aria-label={`${x.cliente}, ${x.tipoNombre}, ${dias[x.semana]} ${x.dia} ${x.hora}, ${x.falta > 0 ? t(`debe ${dinero(x.falta)}`, `owes ${dinero(x.falta)}`) : t("pagado", "paid")}`} style={{ "--x": `${px.toFixed(1)}px`, "--y": `${((px * px) / (2 * R)).toFixed(1)}px`, "--g": `${((px / R) * 57.3).toFixed(2)}deg`, "--d": `${Math.round(i * Math.min(38, 360 / n))}ms` }}><span className="bj-alza"><span className="bj-llega"><Naipe e={x} cinta={x.cliente} /></span></span></button>; })}</div>
    </main>
  );
}

// ── lista: un solitario, con una columna por mes (o por semana si solo hay un mes) ──
function Solitario({ estudio, abrir, nueva }) {
  const l = useLista(estudio), [n, setN] = useState(60), { t, meses, dinero, redondo, dias } = estudio, ref = useRef(null), vistos = l.resultados.slice(0, n); useReparto(ref, estudio.quieto);
  const unMes = l.alcance === "mes" && !l.texto, { year, month } = estudio.mes, fin = new Date(year, month + 1, 0).getDate(), grupos = new Map(unMes ? [1, 8, 15, 22, 29].filter((d) => d <= fin).map((d) => [d, []]) : []);
  for (const e of vistos) { const k = unMes ? Math.floor((e.dia - 1) / 7) * 7 + 1 : e.fecha.slice(0, 7); if (!grupos.has(k)) grupos.set(k, []); grupos.get(k).push(e); }
  const titulo = (k) => (unMes ? (k === fin ? k : t(`${k} al ${Math.min(fin, k + 6)}`, `${k} to ${Math.min(fin, k + 6)}`)) : k ? `${meses[+k.slice(5) - 1]} ${k.slice(0, 4)}` : t("Sin fecha", "No date"));
  return <main className="bj-sala" ref={ref}><div className="bj-cab"><h1>{t("Reservas", "Bookings")}</h1><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></div>
    {(vistos.length > 0 || (unMes && !l.hayFiltro)) && <div className="bj-solitario" data-mes={unMes || undefined}>{[...grupos].map(([k, suyas]) => <section key={k}><h2>{titulo(k)}{suyas.length > 0 && <b>{redondo(suyas.reduce((s, e) => s + (e.estado === "Cancelado" ? 0 : e.total), 0))}</b>}</h2>{!suyas.length && <button type="button" className="bj-libre" data-carta onClick={() => nueva(`${year}-${String(month + 1).padStart(2, "0")}-${String(k).padStart(2, "0")}`)} aria-label={t(`Nueva reserva, ${titulo(k)}`, `New booking, ${titulo(k)}`)}><Plus size={30} aria-hidden="true" /></button>}{suyas.map((e) => <button key={e.id} type="button" className="bj-tira" data-carta data-rojo={esRojo(e) || undefined} data-listo={(e.falta <= 0 && e.total > 0) || undefined} data-pasado={e.pasado || undefined} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${alReves(e.fecha)}` : t("sin fecha", "no date")} ${e.hora}, ${cuando(e, t)}`}>
      <span className="bj-tira-a"><b>{e.dia || "?"}</b><Palo de={e} /></span><span className="bj-tira-b"><strong>{e.cliente}</strong><small>{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : e.falta > 0 ? t(`Debe ${dinero(e.falta)}`, `Owes ${dinero(e.falta)}`) : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")}</small></span><svg viewBox="49 25 152 300" preserveAspectRatio="xMidYMin slice" aria-hidden="true"><Figura e={e} /></svg></button>)}</section>)}</div>}
    {!vistos.length && (!unMes || l.hayFiltro) && <p className="bj-nada">{t("Nada con ese filtro", "Nothing matches")}</p>}{l.resultados.length > n && <button type="button" className="bj-boton" onClick={() => setN((x) => x + 60)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}</main>;
}

// ── ficha: la carta gigante a la izquierda y el paño impreso con sus casillas ──
function Ficha({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero, dias, meses } = estudio, e = f.e, ref = useRef(null), carta = useRef(null), lluvia = useGolpe(e, estudio.quieto, carta); useReparto(ref, estudio.quieto);
  return <main className="bj-sala" ref={ref}>{!e ? <SinFicha f={f} estudio={estudio} ir={ir} className="bj-nada" /> : <div className="bj-ficha" data-testid="ficha">
    <div className="bj-gigante"><div ref={carta} data-carta><Naipe e={e} cinta={e.cliente} titulo="h1" /></div></div>
    <div className="bj-datos"><header><button type="button" className="bj-boton bj-cuadro" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><p><b>{e.tipoNombre}</b>{e.fecha ? `${dias[e.semana]} ${e.dia} ${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}` : ""}</p><em>{cuando(e, t)}</em><Guardar f={f} estudio={estudio} className="bj-guardar" /></header>
      <div className="bj-casillas">{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</div>
      <section className="bj-banca" data-listo={(e.falta <= 0 && e.total > 0) || undefined}><div className="bj-apuesta"><Fichas v={e.total > 0 ? e.parte : 0} cols={4} alto={6} />{lluvia > 0 && <span className="bj-lluvia bj-baja" key={lluvia} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <i key={i} className={`bj-f${i % 3}`} style={{ "--i": i, "--a": `${(i * 53) % 160 - 80}px` }} />)}</span>}</div>
        <div className="bj-cuenta"><small>{e.falta > 0 ? t("Debe", "Owes") : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")}</small><strong>{dinero(e.falta > 0 ? e.falta : e.total)}</strong><p>{t("Pagó", "Paid")} <b>{dinero(e.pagado)}</b> {t("de", "of")} <b>{dinero(e.total)}</b></p><p>{t("Te queda", "You keep")} <b>{dinero(f.queda)}</b></p></div>
        <div className="bj-paga"><Cobro estudio={estudio} e={e} /><Acciones f={f} estudio={estudio} cual={["pagado", "editar"]} /></div></section>
      <div className="bj-tramites"><Mensaje f={f} estudio={estudio} /><Acciones f={f} estudio={estudio} cual={["pdf", "borrar"]} /></div>
      <section className="bj-cartas"><h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} persona={(p, bot) => <><span data-carta><Naipe e={{ ...comoCarta({ ...p, debe: 0, pagado: 0 }), parte: p.pagado ? 1 : 0 }} indice={inicial(p.nombre)} medallon={inicial(p.nombre)} cinta={p.nombre} /></span><small>{p.rol}</small><span className="b-dinero">{dinero(p.pago)}</span>{bot}</>} /></section>
      <section><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></section>
      <section><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></section></div>
  </div>}</main>;
}

// ── equipo: cada persona sentada a la mesa con su carta; lo que le debes son sus fichas ──
function Puestos({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null), ref = useRef(null), [tope] = useState(() => Math.max(1, ...equipo.map((p) => p.debe))); useReparto(ref, estudio.quieto);
  return <main className="bj-sala" ref={ref}><div className="bj-cab"><h1>{t("Equipo", "Team")}</h1><p>{debeEquipo > 0 ? <>{t("Debes", "You owe")} <b>{dinero(debeEquipo)}</b></> : t("Todos pagados", "Everyone is paid")}</p>{debeEquipo > 0 && <button type="button" className="bj-boton bj-fuerte" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="bj-boton" onClick={s.nuevo} data-testid="socio-nuevo"><Plus size={18} aria-hidden="true" />{t("Agregar a alguien", "Add someone")}</button></div>
    <div className="bj-puestos">{equipo.map((p) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)), abierto = ver === p.id; return <article key={p.id} data-testid={`socio-${p.id}`}>
      <div className="bj-retrato" data-carta><Naipe e={comoCarta(p)} indice={inicial(p.nombre)} medallon={p.foto ? " " : inicial(p.nombre)} />{p.foto && <img src={p.foto} alt="" />}</div>
      <div className="bj-puesto"><header><h2>{p.nombre}<small>{p.rol}</small></h2><button type="button" className="bj-icono" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={17} /></button><button type="button" className="bj-icono" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={17} /></button></header>
        {abierto ? <ul>{suyos.slice(0, 40).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{alReves(e.fecha)} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>
          : <div className="bj-monton"><Fichas v={p.debe / tope} hueco={false} cols={3} alto={7} /><div><small>{t("Le debes", "You owe")}</small><strong>{dinero(p.debe)}</strong><p>{t(`${p.eventos} eventos, ${dinero(p.pagado)} pagados`, `${p.eventos} events, ${dinero(p.pagado)} paid`)}</p></div></div>}
        <footer>{p.debe > 0 && <button type="button" className="bj-boton bj-fuerte" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}<Asignar estudio={estudio} socio={p} />{suyos.length > 0 && <button type="button" className="bj-boton" onClick={() => setVer(abierto ? null : p.id)} aria-expanded={abierto} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}</footer></div>
    </article>; })}</div>{!equipo.length && <button type="button" className="bj-hueca" onClick={s.nuevo}><Plus size={34} aria-hidden="true" />{t("Agrega a tu equipo", "Add your team")}</button>}{s.formulario}</main>;
}

// ── metas: la escalera del año, del as a la reina; cada carta se voltea al llegar y el rey es el año entero ──
const VALORES = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q"], PALO_META = { ventas: "moneda", ganancias: "copa", gastos: "espada" };
function Escalera({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio, ref = useRef(null), palo = { palo: PALO_META[m.tipo], equipo: [] }, rojo = !m.gastos || undefined, tope = Math.max(1, ...m.meses.map((x) => x.va)); useReparto(ref, estudio.quieto);
  const [lista, setLista] = useState(estudio.quieto); useEffect(() => { const x = setTimeout(() => setLista(true), 420); return () => clearTimeout(x); }, []);
  return <main className="bj-sala bj-metas" ref={ref}><div className="bj-cab"><h1>{t("Metas", "Goals")}</h1><div className="bj-pasa"><button type="button" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><h2 data-testid="meta-year">{m.year}</h2><button type="button" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button></div><span className="b-alcance">{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</span></div>
    <div className="bj-escalera"><section className="bj-rey" data-carta data-rojo={rojo}><svg viewBox="0 0 250 350" aria-hidden="true"><svg x="50" y="26" width="150" height="142" viewBox="50 26 150 142"><Figura e={{ ...palo, id: `rey${m.tipo}` }} /></svg><Esquinas indice="K" de={palo} /><Filo v={m.gastos ? 1 : m.parte} /></svg>
      <div><small>{m.gastos ? t("Gastado", "Spent") : `${Math.round(m.parte * 100)} %`}</small><strong>{redondo(m.va)}</strong>{!m.gastos && <><p>{t("de", "of")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></p>{m.anual > 0 && m.falta > 0 && <p>{t("Faltan", "Left:")} <b>{redondo(m.falta)}</b></p>}</>}</div></section>
      <ol>{m.meses.map((x, i) => { const cara = lista && (m.gastos ? x.va > 0 : x.llego); return <li key={x.mes} className="b-angosta" data-actual={x.actual || undefined} data-cara={cara || undefined} style={{ "--i": i, "--e": 5 - (i % 6) }}>
        <div className="bj-gira" data-carta aria-hidden="true"><span className="bj-lado"><Naipe e={{ ...palo, id: `m${x.mes}${m.tipo}`, falta: 1, parte: m.gastos ? x.va / tope : 1 }} indice={VALORES[i]}>{i > 9 ? undefined : <Puntos n={i + 1} de={palo} />}</Naipe></span><span className="bj-lado bj-dorso"><svg viewBox="0 0 250 350"><Filo v={m.gastos ? 0 : x.parte} /></svg></span></div>
        <h3>{x.nombre}</h3><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</li>; })}</ol></div></main>;
}

// ── ajustes y demás páginas: la caja de la baraja, con las pestañas asomando, y una carta grande con el contenido ──
function Caja({ estudio, pagina, vista, aqui, secciones }) {
  const ref = useRef(null), hay = vista === "ajustes", hoja = useRef(null), elegir = useCallback((x) => { secciones.elegir(x); hoja.current?.scrollTo(0, 0); }, [secciones]); useReparto(ref, estudio.quieto);
  return <main className="bj-pagina" ref={ref} data-vista={vista}><div className="bj-estuche"><h1>{aqui?.nombre}</h1>
    {hay ? <div className="bj-asoman" role="tablist" aria-orientation="vertical">{secciones.lista.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={secciones.activa === s.id} onClick={() => elegir(s.id)} data-testid={`pestana-${s.id}`} style={{ "--i": i }}>{s.Icono && <s.Icono size={18} aria-hidden="true" />}<span>{s.titulo}</span></button>)}</div>
      : <div className="bj-muestra" aria-hidden="true">{["corazon", "maletin", "corona", "camara"].map((p, i) => <span key={p} data-carta style={{ "--i": i }}><Naipe e={{ id: `${vista}${i}`, palo: p, equipo: [1, 2, 3].slice(i % 3), parte: (i + 1) / 4, falta: 1, total: 1 }} indice={"AKQJ"[i]} /></span>)}</div>}
    <div className="bj-tuck" aria-hidden="true"><Palo de={{ palo: "camara" }} /></div></div>
    <div className="bj-hoja" data-carta ref={hoja}>{pagina}</div></main>;
}
