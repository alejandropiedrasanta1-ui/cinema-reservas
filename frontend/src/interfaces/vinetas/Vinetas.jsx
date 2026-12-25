// Viñetas: el mes es una página de cómic. Cada reserva es una viñeta a línea que se va coloreando con lo cobrado.
import "./vinetas.css";
import { Component, createRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from "lucide-react";
import Numero from "@/components/motion/Numero";
import { Marca } from "../Marco";
import { useRecordado } from "../useEstudio";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import { Dibujo, Golpe, Heroe, Marco, margenes, Rayos, recorte, rejilla, reparte, TRAMA, Trepador } from "./dibujos";

const cl = (...c) => c.filter(Boolean).join(" ");
const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : e.dias === -1 ? t("Ayer", "Yesterday") : t(`Hace ${-e.dias} días`, `${-e.dias} days ago`));
const fechaDe = (e, { dias, meses, t }) => (e.fecha ? `${dias[e.semana]} ${e.dia} ${t("de ", "")}${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}` : t("Sin fecha", "No date"));
const debeDe = (e, { t, redondo }) => (e.falta > 0 ? t(`¡Faltan ${redondo(e.falta)}!`, `${redondo(e.falta)} to go!`) : e.pasado ? t("¡Gracias!", "Thank you!") : t("¡Todo listo!", "All set!"));
const diaDe = (e, { t, dias }) => (e.dias === 0 ? t("¡Es hoy!", "It's today!") : e.dias === 1 ? t("¡Es mañana!", "It's tomorrow!") : e.dias > 1 && e.dias < 7 ? t(`¡Es el ${dias[e.semana]}!`, `It's on ${dias[e.semana]}!`) : e.dias > 0 ? t(`¡En ${e.dias} días!`, `In ${e.dias} days!`) : "");
/** [ref, { w, h }] de un elemento, aunque React lo cambie por otro (uno ya quitado mide 0 y no cuenta). */
function useMedida() {
  const [m, setM] = useState(null), vigia = useRef(null);
  const ref = useCallback((e) => { vigia.current?.disconnect(); if (!e) return; const mide = () => { if (e.clientWidth && e.clientHeight) setM((a) => (a?.w === e.clientWidth && a.h === e.clientHeight ? a : { w: e.clientWidth, h: e.clientHeight })); }; mide(); vigia.current = new ResizeObserver(mide); vigia.current.observe(e); }, []);
  return [ref, m];
}
/** Al subir lo pagado, un estallido: ¡CLIN!, o ¡PAGADO! si ya no falta nada. */
function useGolpe(e) {
  const [g, setG] = useState(null), antes = useRef(null), id = e?.id, pagado = e?.pagado, listo = e?.falta <= 0;
  useEffect(() => { const a = antes.current; antes.current = { id, pagado }; if (!a || a.id !== id || !(pagado > a.pagado)) { setG(null); return undefined; } setG({ n: Date.now(), listo }); const x = setTimeout(() => setG(null), listo ? 1500 : 1050); return () => clearTimeout(x); }, [id, pagado, listo]);
  return g;
}

// ── pasar la página: se copia la hoja que se va y gira por el lomo sobre la nueva ──
class Hoja extends Component {
  nodo = createRef(); copia = null;
  getSnapshotBeforeUpdate(a) { if (a.clave === this.props.clave || this.props.quieto || !this.nodo.current) return null; const c = this.nodo.current.cloneNode(true), de = this.nodo.current.querySelectorAll(".vi-rueda"); return { c, alturas: [...de].map((x) => x.scrollTop) }; }
  componentDidUpdate(_, __, s) {
    if (!s) return; const { c, alturas } = s, n = this.nodo.current, libro = n.parentElement, va = this.props.orden >= _.orden, sombra = document.createElement("i"); this.copia?.remove(); this.copia = c;
    c.inert = true; c.setAttribute("aria-hidden", "true"); c.classList.add("vi-copia"); c.querySelectorAll("[data-testid]").forEach((x) => x.removeAttribute("data-testid")); sombra.className = "vi-sombra"; c.append(sombra); libro.append(c); c.querySelectorAll(".vi-rueda").forEach((x, i) => { x.scrollTop = alturas[i]; });
    n.getAnimations().forEach((x) => x.cancel()); n.style.zIndex = va ? 0 : 3; const op = { duration: 450, easing: "cubic-bezier(.55, 0, .3, 1)" }, plana = { transform: "rotateY(0deg)" }, girada = { transform: "rotateY(-100deg)" };
    const giro = va ? c.animate([plana, girada], op) : n.animate([girada, plana], op); sombra.animate(va ? [{ opacity: 0 }, { opacity: 0.38 }] : [{ opacity: 0 }, { opacity: 0.28 }], op); const fin = () => { c.remove(); n.style.zIndex = ""; }; giro.onfinish = fin; giro.oncancel = fin;
  }
  componentWillUnmount() { this.copia?.remove(); }
  render() { return <div className="vi-hoja" ref={this.nodo} data-vista={this.props.vista}>{this.props.children}</div>; }
}

const ORDEN = ["agenda", "lista", "ficha", "equipo", "metas", "datos", "apariencia", "ajustes", "actualizaciones"];
export default function Vinetas({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto, mes } = estudio, menu = useMenu(estudio), p = { estudio, ir, abrir, nueva }, clave = vista === "agenda" ? `a${mes.year}-${mes.month}` : vista === "ficha" ? `f${id}` : vista, titulo = menu.find((x) => x.id === vista)?.nombre;
  const hoja = pagina && <div className="vi-papel vi-rueda">{pagina}</div>;
  return (
    <div className="vi" data-testid="if-vinetas" style={{ "--trama": TRAMA }}>
      <i className="vi-mesa" aria-hidden="true" />
      <main className="vi-libro"><Hoja clave={clave} vista={vista} quieto={quieto} orden={ORDEN.indexOf(vista) + (vista === "agenda" ? (mes.year * 12 + mes.month) / 1e6 : 0)}>
        <div className="vi-cuadro" key={clave}>
          {vista === "agenda" && <Mes {...p} />}{vista === "lista" && <Tiras {...p} />}{vista === "ficha" && <Doble key={id} id={id} {...p} />}{vista === "equipo" && <Reparto {...p} />}{vista === "metas" && <Subida {...p} />}
          {vista === "ajustes" && <div className="vi-revistero"><div className="vi-lomos vi-rueda" role="tablist" aria-orientation="vertical">{secciones.lista.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={secciones.activa === s.id} style={{ "--i": i }} onClick={() => secciones.elegir(s.id)} data-testid={`pestana-${s.id}`}><b aria-hidden="true">{i + 1}</b><span>{s.titulo}</span></button>)}</div>{hoja}</div>}
          {pagina && vista !== "ajustes" && <div className={`vi-numero vi-n-${vista}`}><header aria-hidden={vista === "actualizaciones" || undefined}><i className="vi-puntos" /><h1>{titulo}</h1></header>{hoja}</div>}
        </div></Hoja></main>
      <aside className="vi-indice"><Marca className="vi-marca" />
        <Nueva nueva={nueva} estudio={estudio} className="vi-nueva"><Plus size={20} strokeWidth={3.5} aria-hidden="true" />{t("Nueva reserva", "New booking")}</Nueva>
        <nav aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir} className={cl("vi-ir", !m.principal && "vi-menor")} />)}</nav></aside>
    </div>
  );
}
const Titulo = ({ children, testid }) => <h2 className="vi-titulo" data-testid={testid}>{children}</h2>;
const Flecha = ({ d, ...p }) => <button type="button" className="vi-flecha" {...p}>{d < 0 ? <ChevronLeft strokeWidth={3.5} /> : <ChevronRight strokeWidth={3.5} />}</button>;

function Mes({ estudio, abrir, nueva }) {
  const { t, eventos, nombreMes, mes, dias, cambiarMes, irHoy, esMesActual, proximo, resumen, redondo, dinero, quieto } = estudio, [ref, m] = useMedida(), [sel, setSel] = useRecordado("vinetas-sel", null), abierta = useRef(null);
  const lista = useMemo(() => eventos.slice(0, 60), [eventos]), manda = lista.find((e) => e.id === proximo?.id) || lista.find((e) => !e.pasado) || lista[0], e = lista.find((x) => x.id === sel), i = lista.indexOf(e);
  const vis = useMemo(() => (m ? reparte(lista.map((x) => (x.id === manda?.id ? 5 : x.pasado ? 1.4 : 2)), m.w, m.h, lista.length > 14 ? 9 : 13) : []), [m, lista, manda?.id]), v = vis[i];
  const cierra = () => { const n = abierta.current; if (!n || quieto || !v) { setSel(null); return; } n.animate([{ clipPath: TODO(m) }, { clipPath: recorte(v.puntos, v.x, v.y) }], { duration: 240, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "forwards" }).onfinish = () => setSel(null); };
  useEffect(() => { const k = (x) => x.key === "Escape" && sel && !document.querySelector('[role="dialog"], [role="alertdialog"]') && setSel(null); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [sel, setSel]);
  return <>
    <header className="vi-cabeza"><Titulo testid="if-mes">{nombreMes} <span>{mes.year}</span></Titulo><Flecha d={-1} onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant" /><Flecha d={1} onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig" />{!esMesActual && <button type="button" className="vi-bot" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}
      <p className="vi-cuentas"><span className="vi-cobrado"><Numero value={resumen.cobrado} format={redondo} /><small>{t("cobrado", "collected")}</small></span><span><Numero value={resumen.falta} format={redondo} /><small>{t("por cobrar", "to collect")}</small></span></p></header>
    <div className="vi-pagina" ref={ref} data-zoom={!!e || undefined}>
      {m && <svg className="vi-sombras" width={m.w} height={m.h} aria-hidden="true">{vis.map((q, k) => <polygon key={k} style={{ "--i": Math.min(k, 9) }} points={q.puntos.map(([x, y]) => `${x + q.x + 6},${y + q.y + 7}`).join(" ")} />)}</svg>}
      <div role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)}>{vis.map((q, k) => { const x = lista[k]; if (!x) return null; const ancha = q.w > q.h * 1.25, jefa = x.id === manda?.id; return <button key={x.id} type="button" className="vi-vineta" data-ancha={ancha || undefined} data-jefa={jefa || undefined} data-pasado={x.pasado || undefined} aria-pressed={x.id === e?.id} tabIndex={e ? -1 : undefined} style={{ left: q.x, top: q.y, width: q.w, height: q.h, clipPath: recorte(q.puntos), "--i": Math.min(k, 9), ...margenes(q) }} onClick={() => setSel(x.id)} data-testid={`ev-${x.id}`}
        aria-label={`${x.cliente}, ${x.tipoNombre}, ${fechaDe(x, estudio)} ${x.hora}, ${cuando(x, t)}, ${x.falta > 0 ? t(`debe ${dinero(x.falta)}`, `owes ${dinero(x.falta)}`) : t("pagado", "paid")}`}>
        <Dibujo tipo={x.tipo} parte={x.parte} w={ancha ? q.w * 0.5 : q.w} h={ancha ? q.h : q.h * 0.72} rapido={jefa} lado={ancha ? "xMax" : "xMid"} grueso={Math.min(4.5, Math.max(2.6, Math.min(q.w, q.h) / 60))} />
        <span className="vi-fecha"><b>{x.dia}</b>{dias[x.semana].slice(0, 3)}</span>
        <span className="vi-globos">{[jefa && diaDe(x, estudio), x.falta > 0 && debeDe(x, estudio)].filter(Boolean).map((f) => <span key={f} className="vi-globo">{f}</span>)}</span>
        <span className="vi-pie"><b>{x.cliente}</b><small>{[x.hora, x.lugar].filter(Boolean).join(", ")}</small></span>{x.falta <= 0 && x.total > 0 && <Golpe fijo texto={t("¡Pagado!", "Paid!")} />}<Marco v={q} /></button>; })}</div>
      {m && !lista.length && <div className="vi-blanca"><Dibujo tipo="otro" parte={0} w={m.w * 0.5} h={m.h} rapido lado="xMax" /><button type="button" className="vi-globo" onClick={() => nueva()}>{t("¡Página en blanco!", "Blank page!")}<span>{t("Agregar un evento", "Add an event")}</span></button></div>}
      {e && v && <Abierta key="x" ref2={abierta} {...{ e, v, m, estudio, abrir, cierra }} otro={lista.length > 1 && ((d) => setSel(lista[(i + d + lista.length) % lista.length].id))} />}
    </div></>;
}
const TODO = (m) => recorte([[0, 0], [m.w, 0], [m.w, m.h], [0, m.h]]);

function Abierta({ e, v, m, estudio, abrir, cierra, otro, ref2 }) {
  const { t, dinero, quieto } = estudio, golpe = useGolpe(e), de = useRef(v);
  useLayoutEffect(() => { if (!quieto) ref2.current.animate([{ clipPath: recorte(de.current.puntos, de.current.x, de.current.y) }, { clipPath: TODO(m) }], { duration: 420, easing: "cubic-bezier(.65, 0, .35, 1)" }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <article className="vi-abierta" ref={ref2} data-listo={e.falta <= 0 || undefined}>
    <div className="vi-escena" key={e.id}><Dibujo tipo={e.tipo} parte={e.parte} w={m.w * 0.5} h={m.h * 0.86} rapido grueso={5} /><span className="vi-fecha"><b>{e.dia}</b>{estudio.dias[e.semana].slice(0, 3)}</span>{e.falta <= 0 && e.total > 0 && !golpe && <Golpe fijo texto={t("¡Pagado!", "Paid!")} />}<h3>{e.cliente}</h3></div>
    <div className="vi-guion"><div className="vi-globo vi-habla"><p>{e.tipoNombre}, {cuando(e, t).toLowerCase()}</p><h4>{e.falta > 0 ? t("¡Faltan!", "Still to go!") : debeDe(e, estudio)}</h4><strong><Numero value={e.falta > 0 ? e.falta : e.total} format={dinero} /></strong><p>{t("Pagó", "Paid")} <Numero value={e.pagado} format={dinero} /> {t("de", "of")} {dinero(e.total)}</p><Cobro estudio={estudio} e={e} /></div>
      <ul className="vi-datos"><li>{fechaDe(e, estudio)}{e.hora && `, ${e.hora}`}</li><li>{e.lugar || t("Sin lugar todavía", "No venue yet")}</li>{(e.paquete || e.invitados > 0) && <li>{[e.paquete, e.invitados > 0 && t(`${e.invitados} invitados`, `${e.invitados} guests`)].filter(Boolean).join(", ")}</li>}</ul>
      {e.equipo.length > 0 && <ul className="vi-van" aria-label={t("Equipo", "Team")}>{e.equipo.slice(0, 6).map((q) => <li key={q.id}><Heroe nombre={q.nombre} id={q.id} chico foto={estudio.equipo.find((x) => x.id === q.id)?.foto} />{q.nombre.split(" ")[0]}</li>)}</ul>}
      <footer><button type="button" className="vi-bot vi-fuerte" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir reserva", "Open booking")}</button>{otro && <><Flecha d={-1} onClick={() => otro(-1)} aria-label={t("Evento anterior", "Previous event")} /><Flecha d={1} onClick={() => otro(1)} aria-label={t("Evento siguiente", "Next event")} /></>}<button type="button" className="vi-flecha" onClick={cierra} aria-label={t("Volver a la página", "Back to the page")}><X strokeWidth={3.5} /></button></footer></div>
    {golpe && <Golpe key={golpe.n} grande={golpe.listo} texto={golpe.listo ? t("¡Pagado!", "Paid!") : t("¡Clin!", "Ka-ching!")} />}
  </article>;
}

function Tiras({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(40), { t, dinero, dias, meses } = estudio, [ref, m] = useMedida(), visibles = l.resultados.slice(0, n), alto = m ? Math.min(176, Math.max(104, (m.h - 14) / Math.max(1, visibles.length) - 14)) : 104;
  return <><header className="vi-cabeza"><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></header>
    <div className="vi-tiras vi-rueda" ref={ref} style={{ "--h": `${alto}px` }}>{visibles.map((e, i) => <button key={e.id} type="button" className="vi-tira" style={{ "--i": Math.min(i, 9) }} data-cancelada={e.estado === "Cancelado" || undefined} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`}>
      <span className="vi-t1"><b>{e.fecha ? e.dia : "?"}</b><small>{e.fecha ? <>{dias[e.semana].slice(0, 3)}<br />{meses[+e.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase()} {e.fecha.slice(2, 4)}</> : t("sin fecha", "no date")}</small></span>
      <span className="vi-t2"><Dibujo tipo={e.tipo} parte={e.estado === "Cancelado" ? 0 : e.parte} w={190} h={alto} grueso={3} /></span>
      <span className="vi-t3"><b>{e.cliente}</b><small>{[e.tipoNombre, e.hora, e.lugar].filter(Boolean).join(", ")}</small></span>
      <span className="vi-t4"><span className="vi-globo">{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : cuando(e, t)}</span></span>
      <span className="vi-t5" data-pagado={e.falta <= 0 || undefined}><b>{e.falta > 0 ? dinero(e.falta) : t("¡Pagado!", "Paid!")}</b><small>{e.falta > 0 ? t(`falta de ${dinero(e.total)}`, `left of ${dinero(e.total)}`) : dinero(e.total)}</small></span></button>)}
      {!visibles.length && <div className="vi-nada"><Rayos /><span className="vi-globo">{t("¡Aquí no hay nadie!", "Nobody here!")}</span></div>}{l.resultados.length > n && <button type="button" className="vi-bot vi-mas" onClick={() => setN((x) => x + 40)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}</div></>;
}

function Doble({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero } = estudio, e = f.e, [ref, m] = useMedida(), golpe = useGolpe(e);
  if (!e) return <div className="vi-doble" ref={ref}><SinFicha f={f} estudio={estudio} ir={ir} className="vi-globo vi-perdida" /></div>;
  return <div className="vi-doble" ref={ref}>
    <section className="vi-izq vi-rueda">
      <h1 className="vi-titulo">{e.cliente}</h1>
      <div className="vi-splash" data-listo={e.falta <= 0 || undefined}><Dibujo tipo={e.tipo} parte={e.parte} w={m ? m.w * 0.25 : 300} h={m ? m.h * 0.46 : 400} rapido lado="xMax" grueso={4.5} /><span className="vi-fecha"><b>{e.fecha ? e.dia : "?"}</b>{e.fecha ? estudio.dias[e.semana].slice(0, 3) : ""}</span>
        <div className="vi-globo vi-habla"><h4>{e.falta > 0 ? t("¡Faltan!", "Still to go!") : t("¡Todo pagado!", "All paid!")}</h4><strong><Numero value={e.falta > 0 ? e.falta : e.total} format={dinero} /></strong><p>{t("Pagó", "Paid")} {dinero(e.pagado)} {t("de", "of")} {dinero(e.total)}</p><Cobro estudio={estudio} e={e} /></div>
        <p className="vi-queda">{t("Te queda", "You keep")} <b>{dinero(f.queda)}</b></p>{golpe && <Golpe key={golpe.n} grande={golpe.listo} texto={golpe.listo ? t("¡Pagado!", "Paid!") : t("¡Clin!", "Ka-ching!")} />}</div>
      <div className="vi-elenco"><h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} persona={(p, bot) => <div className="vi-actor"><Heroe nombre={p.nombre} id={p.id} chico foto={estudio.equipo.find((q) => q.id === p.id)?.foto} /><span><b>{p.nombre}</b><small>{p.rol}, {dinero(p.pago)}</small></span>{bot}</div>} /></div>
    </section>
    <section className="vi-der vi-rueda"><div className="vi-ficha" data-testid="ficha">
      <header><button type="button" className="vi-flecha" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft strokeWidth={3.5} /></button><p>{e.tipoNombre}, {fechaDe(e, estudio)}<b>{cuando(e, t)}</b></p><Guardar f={f} estudio={estudio} className="vi-bot vi-guardar" /></header>
      <div className="vi-cartuchos">{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</div>
      <div className="vi-actos"><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /></div>
      <h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} />
      <h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} />
    </div></section>
  </div>;
}

function Reparto({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, redondo, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null);
  return <><header className="vi-cabeza"><Titulo>{debeEquipo > 0 ? <>{t("Debes", "You owe")} <Numero value={debeEquipo} format={redondo} /></> : t("¡A mano!", "All square!")}</Titulo><span className="vi-hueco" />{debeEquipo > 0 && <button type="button" className="vi-bot vi-fuerte" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="vi-bot" onClick={s.nuevo} data-testid="socio-nuevo"><Plus size={19} strokeWidth={3.5} aria-hidden="true" />{t("Agregar a alguien", "Add someone")}</button></header>
    {equipo.length > 0 && <div className="vi-heroes vi-rueda" data-pocos={equipo.length <= 5 || undefined} style={{ "--n": equipo.length }}>{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)); return <article key={p.id} data-testid={`socio-${p.id}`} data-tinta={i % 3} data-paz={p.debe <= 0 || undefined} style={{ "--i": Math.min(i, 9) }}>
      <div className="vi-retrato"><Heroe nombre={p.nombre} id={p.id} foto={p.foto} /><span className="vi-globo">{p.debe > 0 ? <>{t("Me debes", "You owe me")} <b><Numero value={p.debe} format={dinero} /></b></> : t("¡Estamos a mano!", "We're all square!")}</span></div>
      <div className="vi-dato"><h3>{p.nombre}</h3><p><small>{t("Poder", "Power")}</small>{p.rol || t("Secreto", "Secret")}</p><p><small>{t("Misiones", "Missions")}</small>{t(`${p.eventos} eventos`, `${p.eventos} events`)}</p><p><small>{t("Ganado", "Earned")}</small>{dinero(p.pagado)}</p></div>
      <footer>{p.debe > 0 && <button type="button" className="vi-bot vi-fuerte" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}{suyos.length > 0 && <button type="button" className="vi-bot" onClick={() => setVer(ver === p.id ? null : p.id)} aria-expanded={ver === p.id} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}<span className="vi-corte" /><Asignar estudio={estudio} socio={p} /><button type="button" className="vi-flecha" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={17} strokeWidth={2.6} /></button><button type="button" className="vi-flecha" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={17} strokeWidth={2.6} /></button></footer>
      {ver === p.id && <div className="vi-misiones"><button type="button" className="vi-flecha" onClick={() => setVer(null)} aria-label={t("Cerrar", "Close")}><X strokeWidth={3.5} /></button><ul className="vi-rueda">{suyos.slice(0, 30).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{e.fecha.split("-").reverse().join("/")} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul></div>}
    </article>; })}</div>}{!equipo.length && <div className="vi-nada"><Rayos /><button type="button" className="vi-globo" onClick={s.nuevo}>{t("¡Arma tu equipo!", "Build your team!")}</button></div>}{s.formulario}</>;
}

function Subida({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio, [ref, d] = useMedida(), v = Math.min(1, m.parte), mayor = Math.max(1, ...m.meses.map((x) => x.va));
  const vis = useMemo(() => (d ? rejilla(12, 4, d.w, d.h, 12) : []), [d]);
  return <><header className="vi-cabeza"><Titulo testid="meta-year">{m.year}</Titulo><Flecha d={-1} onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant" /><Flecha d={1} onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig" /><span className="vi-hueco" /><span className="b-alcance" role="group" aria-label={t("Qué se mide", "What to track")}>{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</span></header>
    <div className="vi-subida" key={`${m.year}${m.tipo}`}>
      <section className="vi-torre" style={{ "--v": m.gastos ? 0 : v }}><i className="vi-puntos" />{!m.gastos && <p className="vi-cima"><small>{t("Meta", "Goal")}</small><Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></p>}
        <div className="vi-edificio"><span aria-hidden="true"><i /></span>{!m.gastos && <div className="vi-sube"><Trepador />{m.anual > 0 && <b className="vi-globo">{Math.round(m.parte * 100)} %</b>}</div>}</div>
        <p className="vi-base"><strong><Numero value={m.va} format={redondo} /></strong><small>{m.gastos ? t("gastado", "spent") : m.anual > 0 && m.falta > 0 ? t(`faltan ${redondo(m.falta)}`, `${redondo(m.falta)} to go`) : t("este año", "this year")}</small></p></section>
      <div className="vi-meses" ref={ref}>{d && <svg className="vi-sombras" width={d.w} height={d.h} aria-hidden="true">{vis.map((q, k) => <polygon key={k} style={{ "--i": k * 0.7 }} points={q.puntos.map(([x, y]) => `${x + q.x + 6},${y + q.y + 7}`).join(" ")} />)}</svg>}
        {vis.map((q, k) => { const x = m.meses[k]; return <div key={x.mes} className="vi-mes" data-llego={x.llego || undefined} data-actual={x.actual || undefined} data-luego={(!x.pasado && !x.actual) || undefined} style={{ left: q.x, top: q.y, width: q.w, height: q.h, clipPath: recorte(q.puntos), ...margenes(q), "--i": k * 0.7, "--v": m.gastos ? x.va / mayor : Math.min(1, x.parte) }}>
          <i className="vi-nivel" aria-hidden="true"><i className="vi-puntos" /></i><b className="vi-mesnom">{x.nombre}</b><p><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} vacio={t("Poner meta", "Set goal")} al={(y) => m.ponMes(x.mes, y)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</p>{x.llego && <Golpe fijo texto={t("¡Zas!", "Pow!")} />}<Marco v={q} /></div>; })}</div>
    </div></>;
}
