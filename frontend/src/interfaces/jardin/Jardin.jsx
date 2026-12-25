// Jardín: cada evento es una planta. Crece con lo cobrado, florece al quedar pagada y sus raíces son el equipo.
import "./jardin.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Briefcase, CalendarDays, ChevronLeft, ChevronRight, Crown, Heart, Monitor, PartyPopper, Pencil, Plus, Trash2 } from "lucide-react";
import { Marca } from "../Marco";
import { useRecordado } from "../useEstudio";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import { azar, Brote, Flor, formaDe, Frondas, geometria, Planta, Regadera, semilla, tonoDe, useMedida, useRiego } from "./Planta";

const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : t("Ya pasó", "Past"));
const alReves = (f) => f.split("-").reverse().join("/"), primero = (n) => n.split(" ")[0], inicial = (n) => (n.trim()[0] || "?").toUpperCase(), entre = (a, v, b) => Math.max(a, Math.min(b, v));
// cada mes tiene su cielo y su tierra: [claro, tierra], [noche, tierra de noche]
const CIELOS = [["#e6dcf4", "#4f2946"], ["#f3d2e2", "#57284a"], ["#ffd5d3", "#5f2a3e"], ["#fbd0e2", "#5b2a44"], ["#dedafa", "#4d2a4a"], ["#cbe2f4", "#472a4a"], ["#c5ebe6", "#4a2c44"], ["#cfe6fb", "#4b2b48"], ["#ffdab8", "#642c34"], ["#ffcfb0", "#6a2e30"], ["#f9cac6", "#61293a"], ["#f6d9de", "#5b2a3c"]];
const NOCHES = [["#19153a", "#2a1530"], ["#221238", "#2e1630"], ["#26123a", "#32162c"], ["#241040", "#2e142e"], ["#171642", "#281432"], ["#0f1d3e", "#261632"], ["#0e2238", "#28172e"], ["#111d44", "#271532"], ["#261432", "#341824"], ["#2b142c", "#381922"], ["#241230", "#321726"], ["#1b1230", "#2e1626"]];

export default function Jardin({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto, mes, oscuro } = estudio, menu = useMenu(estudio), aqui = menu.find((m) => m.id === vista), [cielo, tierra] = (oscuro ? NOCHES : CIELOS)[mes.month], lugar = vista === "ficha" ? id : vista;
  // al cambiar de pantalla cruzan hojas grandes que descubren la escena
  const [cruza, setCruza] = useState(0), primera = useRef(true);
  useLayoutEffect(() => { if (primera.current) { primera.current = false; return undefined; } if (quieto) return undefined; setCruza((n) => n + 1); const x = setTimeout(() => setCruza(0), 760); return () => clearTimeout(x); }, [lugar, quieto]);
  return (
    <div className="jd" data-testid="if-jardin" style={{ "--cielo": cielo, "--tierra": tierra }}>
      <div className="jd-escena" key={lugar} data-cruza={cruza > 0 || undefined}>
        {vista === "agenda" && <Bancal {...{ estudio, abrir, nueva }} />}
        {vista === "lista" && <Sobres {...{ estudio, abrir }} />}
        {vista === "ficha" && <Lamina {...{ id, estudio, ir }} />}
        {vista === "equipo" && <Macetas {...{ estudio, abrir }} />}
        {vista === "metas" && <Arbol {...{ estudio }} />}
        {pagina && <Jardinera {...{ pagina, vista, aqui, secciones }} />}
      </div>
      <footer className="jd-tierra"><nav aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir} title={m.nombre} className={m.principal ? "jd-estaca" : "jd-estaca jd-menor"}><Brote className="jd-brotecito" />{m.Icono && <m.Icono size={18} aria-hidden="true" />}<span>{m.nombre}</span></IrA>)}</nav>
        <Nueva nueva={nueva} estudio={estudio} className="jd-siembra"><Plus size={19} strokeWidth={3} aria-hidden="true" /><span>{t("Nueva reserva", "New booking")}</span></Nueva><Marca className="jd-marca" /></footer>
      {cruza > 0 && <Frondas key={cruza} />}
    </div>
  );
}

const Pasa = ({ antes, sig, tAntes, tSig, dAntes, dSig, children }) => <div className="jd-pasa"><button type="button" onClick={antes} aria-label={tAntes} data-testid={dAntes}><ChevronLeft /></button>{children}<button type="button" onClick={sig} aria-label={tSig} data-testid={dSig}><ChevronRight /></button></div>;

// ── agenda: el suelo es el mes y cada planta crece en su día ──
function Bancal({ estudio, abrir, nueva }) {
  const { t, quieto, eventos, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, dinero, redondo, dias, hoy } = estudio, [sel, setSel] = useRecordado("jardin-sel", null), caja = useRef(null), [W, H] = useMedida(caja), botones = useRef({});
  // al cambiar de mes las plantas se recogen, pasa el viento y brotan las nuevas
  const clave = `${mes.year}-${mes.month}`, [puesta, setPuesta] = useState({ clave, eventos }), [viento, setViento] = useState(0), viva = puesta.clave === clave;
  useEffect(() => {
    if (puesta.clave === clave) return undefined;
    if (quieto) { setPuesta({ clave, eventos }); return undefined; }
    setViento((n) => n + 1); const a = setTimeout(() => setPuesta({ clave, eventos }), 330), b = setTimeout(() => setViento(0), 1300); return () => { clearTimeout(a); clearTimeout(b); };
  }, [clave, quieto]);      // eslint-disable-line react-hooks/exhaustive-deps
  const lista = viva ? eventos : puesta.eventos, n = lista.length, e = lista.find((x) => x.id === sel) || lista.find((x) => x.id === proximo?.id) || lista[0] || null, riego = useRiego(e, quieto);
  const mx = 50, hondo = entre(128, H * .27, 380), banda = entre(192, H * .255, 250), suelo = H - hondo, cuantos = new Date(mes.year, mes.month + 1, 0).getDate(), X = (d) => mx + ((d - .5) * (W - 2 * mx)) / cuantos;
  const esc = entre(.4, (suelo - banda - 30) / 360, 2) * (n > 14 ? Math.max(.5, 1 - (n - 14) * .016) : 1), alto = (suelo - banda - 34 - 52 * esc) / esc;
  // el pie va en su día; la copa se inclina lo justo para no taparse con las vecinas
  const plantas = useMemo(() => {
    if (!W) return []; const hueco = Math.min(116, (W - 2 * mx) / Math.max(1, n)), pie = lista.map((x, i) => { const mismos = lista.filter((y) => y.dia === x.dia), k = mismos.indexOf(x); return X(x.dia) + (k - (mismos.length - 1) / 2) * Math.min(13, 60 / mismos.length); }), copa = [...pie];
    for (let v = 0; v < 160; v++) for (let i = 0; i < n; i++) { if (i && copa[i] - copa[i - 1] < hueco) { const m = (hueco - copa[i] + copa[i - 1]) / 2; copa[i] += m; copa[i - 1] -= m; } copa[i] = entre(mx + 4, copa[i], W - mx - 4); }
    return lista.map((x, i) => { const a = alto * (.86 + azar(semilla(x.id) ^ 3)() * .14), dx = (copa[i] - pie[i]) / esc, G = geometria(x, a, dx); return { e: x, pie: pie[i], a, dx, hueco, G, px: pie[i] + G.punta.x * esc, py: -G.punta.y * esc, radio: G.lista ? (x.pasado ? 46 : 54) * esc : 34 * esc }; });
  }, [lista, W, esc, alto, n, clave]);      // eslint-disable-line react-hooks/exhaustive-deps
  const p = plantas.find((x) => x.e.id === e?.id), conNombre = (plantas[0]?.hueco || 0) > 78, anchoT = entre(530, W * .45, 900), izqT = p ? entre(Math.max(360, W * .335), p.px - anchoT / 2, W - anchoT - 26) : 0, diaHoy = +hoy.slice(8, 10), xs = esMesActual ? X(diaHoy) : `${mes.year}-${mes.month + 101}` > `${hoy.slice(0, 4)}-${+hoy.slice(5, 7) + 100}` ? 66 : W - 66;
  const flechas = (x) => { const i = lista.findIndex((q) => botones.current[q.id] === x.target), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[x.key]; if (j === undefined || i < 0) return; x.preventDefault(); botones.current[lista[entre(0, j, n - 1)].id].focus(); };
  return (
    <main className="jd-bancal" ref={caja} data-riega={riego > 0 || undefined} style={{ "--suelo": `${suelo}px`, "--hondo": `${hondo}px`, "--banda": `${banda}px` }}>
      <h1 className="sr-only">{t("Agenda", "Calendar")}</h1>
      {W > 0 && <><div className="jd-astro" data-bajo={!esMesActual || undefined} style={{ transform: `translate(${xs}px, ${esMesActual ? banda + 58 : suelo - 26}px)` }} aria-hidden="true"><i /></div>{esMesActual && <i className="jd-rayo" style={{ left: xs, top: banda + 122, height: suelo - banda - 122 }} aria-hidden="true" />}<Suelo w={W} h={hondo} s={mes.month + 1} /></>}
      <section className="jd-mes"><h2 data-testid="if-mes" key={clave}>{nombreMes} <small>{mes.year}</small></h2><div className="jd-mando"><Pasa antes={() => cambiarMes(-1)} sig={() => cambiarMes(1)} tAntes={t("Mes anterior", "Previous month")} tSig={t("Mes siguiente", "Next month")} dAntes="if-mes-ant" dSig="if-mes-sig" />{!esMesActual && <button type="button" className="jd-boton" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}</div><p><b>{redondo(resumen.cobrado)}</b> {t("cobrado", "collected")}<br /><b>{redondo(resumen.falta)}</b> {t("por cobrar", "to collect")}</p></section>
      {W > 0 && <div className="jd-dias">{Array.from({ length: cuantos }, (_, i) => { const suyo = lista.find((x) => x.dia === i + 1), f = `${mes.year}-${String(mes.month + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`; return <button key={i} type="button" tabIndex={-1} style={{ left: X(i + 1) }} data-evento={!!suyo || undefined} data-elegido={(e && e.dia === i + 1) || undefined} data-hoy={f === hoy || undefined} onClick={() => nueva(f)} title={t(`Nueva reserva el ${i + 1}`, `New booking on the ${i + 1}`)} aria-label={t(`Nueva reserva el ${i + 1}`, `New booking on the ${i + 1}`)}>{i + 1}</button>; })}{esMesActual && <b style={{ left: X(diaHoy) }}>{t("Hoy", "Today")}</b>}</div>}
      <div className="jd-plantas" role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)} onKeyDown={flechas} key={puesta.clave} data-recoge={!viva || undefined}>{plantas.map(({ e: x, pie, a, dx, hueco, px, py, radio }, i) => { const es = x.id === e?.id, w = Math.min(hueco, 116); return <button key={x.id} ref={(q) => { if (q) botones.current[x.id] = q; else delete botones.current[x.id]; }} type="button" className="jd-planta" aria-pressed={es} tabIndex={es ? 0 : -1} data-testid={`ev-${x.id}`} onClick={() => (es ? abrir(x.id) : setSel(x.id))} style={{ left: px - w / 2, width: w, height: py + radio + (conNombre ? 30 : 4) }}
        aria-label={`${x.cliente}, ${x.tipoNombre}, ${dias[x.semana]} ${x.dia} ${x.hora}, ${x.falta > 0 ? t(`debe ${dinero(x.falta)}`, `owes ${dinero(x.falta)}`) : t("pagado", "paid")}`}>
        <svg className="jd-lienzo" style={{ left: pie - px + w / 2 }} aria-hidden="true"><g transform={`scale(${esc})`}><g className="jd-mece"><Planta e={x} alto={a} dx={dx} letra={16 / esc} raiz={(hondo - (es ? 66 : 40)) / esc - (es ? 14 : 30)} abre={(es ? entre(54, hueco * .8, 78) : Math.min(24, hueco * .3)) / esc} nombres={es} crece={viva} d={riego ? 0 : Math.round(i * Math.min(40, 220 / n))} /></g></g></svg>
        <span className="jd-nombre" data-siempre={conNombre || undefined}>{x.cliente}</span></button>; })}</div>
      {p && viva && <><svg className="jd-cuerda" aria-hidden="true" key={`c${e.id}`}><path pathLength="1" d={`M${entre(izqT + 40, p.px, izqT + anchoT - 40)} ${banda - 44}Q${p.px + 16} ${(banda + suelo - p.py - p.radio) / 2} ${p.px} ${suelo - p.py - p.radio * .5}`} /></svg>
        <article className="jd-etiqueta" key={e.id} style={{ left: izqT, width: anchoT }}><div><p className="jd-tipo"><i style={{ background: tonoDe(e)[0] }} />{e.tipoNombre}<b>{cuando(e, t)}</b></p><h3>{e.cliente}</h3><p>{[`${dias[e.semana]} ${e.dia}`, e.hora].filter(Boolean).join(", ")}</p><p className="jd-corta">{[e.lugar, e.invitados ? t(`${e.invitados} invitados`, `${e.invitados} guests`) : "", e.paquete].filter(Boolean).join(", ")}</p></div>
          <div><p className="jd-debe">{e.falta > 0 ? t("Debe", "Owes") : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")} <strong>{dinero(e.falta > 0 ? e.falta : e.total)}</strong></p><Cobro estudio={estudio} e={e} /><button type="button" className="jd-boton" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir reserva", "Open booking")}</button></div></article></>}
      {p && riego > 0 && <Riego key={riego} x={p.pie} y={banda - 6} alto={suelo - banda + 6} flor={p.G.lista && [p.px, suelo - p.py]} color={tonoDe(e)[2]} />}
      {!n && viva && W > 0 && <button type="button" className="jd-vacio" onClick={() => nueva()}><Brote /><span>{t("Sin eventos. Agrega el primero.", "No events. Add the first one.")}</span></button>}
      {viento > 0 && <div className="jd-viento" key={viento} aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--i": i, top: `${(i * 37) % 74}%` }} />)}</div>}
    </main>
  );
}
/** Tierra vista de corte: borde con pasto, vetas y piedras. */
function Suelo({ w, h, s = 1 }) {
  const m = useMemo(() => { const r = azar(s * 991), a = [], n = Math.round(w / 46); let borde = "M0 7"; for (let i = 1; i <= n; i++) borde += `Q${((i - .5) * w) / n} ${r() * 9 - 1} ${(i * w) / n} ${4 + r() * 5}`; for (let i = 0; i < w / 60; i++) a.push([r() * w, 44 + r() * (h - 40), 4 + r() * 13, r() * 60 - 30, i % 3]); return { borde, piedras: a, pasto: Array.from({ length: Math.round(w / 34) }, () => [r() * w, 7 + r() * 9, r() * 8 - 4]) }; }, [w, h, s]);
  return <svg className="jd-suelo" width={w} height={h + 14} viewBox={`0 -8 ${w} ${h + 14}`} aria-hidden="true"><path d={`${m.borde}V${h + 8}H0Z`} className="jd-t1" /><path d={`M0 ${h * .52}Q${w * .25} ${h * .4} ${w * .5} ${h * .54}T${w} ${h * .46}V${h + 8}H0Z`} className="jd-t2" /><path d={`M0 ${h * .82}Q${w * .3} ${h * .92} ${w * .6} ${h * .78}T${w} ${h * .86}V${h + 8}H0Z`} className="jd-t2" />{m.piedras.map(([x, y, k, g, c], i) => <ellipse key={i} cx={x} cy={y} rx={k} ry={k * .62} transform={`rotate(${g} ${x} ${y})`} className={c ? "jd-piedra" : "jd-piedra jd-clara"} />)}{m.pasto.map(([x, k, g], i) => <path key={i} d={`M${x - 3} 7Q${x - 3 + g} ${-k * .5} ${x - 6 + g} ${-k}M${x} 7Q${x} ${-k * .6} ${x + g} ${-k * 1.3}M${x + 3} 7Q${x + 4} ${-k * .4} ${x + 7 + g} ${-k * .8}`} className="jd-pasto" />)}</svg>;
}
/** La regadera riega; si la planta quedó pagada, suelta polen. */
const Riego = ({ x, y, alto, flor, color }) => <div className="jd-riego" aria-hidden="true"><div style={{ transform: `translate(${x + 16}px, ${y}px)` }}><Regadera className="jd-regadera" />{Array.from({ length: 14 }, (_, i) => <i key={i} style={{ "--i": i, "--x": `${((i * 29) % 44) - 40}px`, "--y": `${alto - 60}px` }} />)}</div>{flor && <div style={{ transform: `translate(${flor[0]}px, ${flor[1]}px)` }}>{Array.from({ length: 22 }, (_, i) => <b key={i} style={{ "--i": i, "--x": `${Math.cos(i * 2.4) * (60 + (i % 5) * 26)}px`, "--y": `${-50 - (i % 7) * 26}px`, background: color }} />)}</div>}</div>;

// ── lista: sobres de semillas en estantes; las semillas pintadas son lo cobrado ──
const CENTRO = { tulipan: "translate(0 42) scale(1.5)", campana: "translate(0 -10) scale(.98)" };
const Dibujo = ({ e, className }) => { const f = formaDe(e); return <svg viewBox="-58 -58 116 116" className={className} aria-hidden="true"><g transform={CENTRO[f] || "scale(1.08)"}><Flor forma={f} tono={tonoDe(e)} /></g></svg>; };
function Sobres({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(48), { t, dinero, dias, meses } = estudio, vistos = l.resultados.slice(0, n);
  return <main className="jd-sala"><div className="jd-cab"><h1>{t("Reservas", "Bookings")}</h1><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></div>
    <div className="jd-estantes" data-pocos={vistos.length < 13 || undefined}>{vistos.map((e, i) => <button key={e.id} type="button" className="jd-sobre" data-pasado={e.pasado || undefined} style={{ "--flor": tonoDe(e)[0], "--i": Math.min(i, 16) }} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${alReves(e.fecha)}` : t("sin fecha", "no date")} ${e.hora}, ${cuando(e, t)}`}>
      <span className="jd-solapa" /><small>{e.fecha ? `${e.dia} ${meses[+e.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase()} ${e.fecha.slice(0, 4)}` : t("Sin fecha", "No date")}</small><Dibujo e={e} className="jd-dibujo" /><strong>{e.cliente}</strong><span className="jd-granos" aria-hidden="true">{Array.from({ length: 8 }, (_, k) => <i key={k} data-on={(e.total > 0 && e.parte * 8 >= k + .5) || undefined} />)}</span><em>{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : e.falta > 0 ? t(`Debe ${dinero(e.falta)}`, `Owes ${dinero(e.falta)}`) : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")}</em></button>)}</div>
    {!vistos.length && <div className="jd-nada"><Brote /><p>{l.hayFiltro ? t("Nada con ese filtro", "Nothing matches") : t("Sin reservas aquí", "No bookings here")}</p></div>}{l.resultados.length > n && <button type="button" className="jd-boton jd-mas" onClick={() => setN((x) => x + 48)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}</main>;
}

// ── ficha: lámina de herbario; cada dato señala una parte de la planta y el equipo cuelga de las raíces ──
function Lineas({ dep }) {
  const [l, setL] = useState([]), yo = useRef(null);
  useLayoutEffect(() => {
    const el = yo.current.parentElement, mide = () => {
      const z = el.getBoundingClientRect(), ancla = (k) => { const r = el.querySelector(`[data-ancla="${k}"]`)?.getBoundingClientRect(); return r && [r.left + r.width / 2 - z.left, r.top + r.height / 2 - z.top]; }, base = ancla("base");
      const nuevas = [...el.querySelectorAll("[data-guia]")].map((x) => { const a = ancla(x.dataset.guia), r = x.getBoundingClientRect(); if (!a) return null; const izq = r.left - z.left < a[0], x0 = (izq ? r.right : r.left) - z.left, y0 = r.bottom - z.top - 1, xm = x0 + (a[0] - x0) * .42; return { d: `M${x0} ${y0}H${xm.toFixed(0)}L${a[0].toFixed(1)} ${a[1].toFixed(1)}`, fin: a }; }).filter(Boolean);
      const raices = base ? [...el.querySelectorAll(".jd-gente .b-equipo li")].map((x) => { const r = x.getBoundingClientRect(), x1 = r.left + r.width / 2 - z.left, y1 = r.top - z.top + 4, k = y1 - base[1]; return { d: `M${base[0]} ${base[1]}C${base[0] + (x1 - base[0]) * .1} ${base[1] + k * .55} ${x1} ${y1 - k * .62} ${x1} ${y1}`, raiz: true, pagado: x.dataset.pagado }; }) : [];
      setL((v) => { const todo = [...nuevas, ...raices]; return JSON.stringify(v) === JSON.stringify(todo) ? v : todo; });
    };
    mide(); const ob = new ResizeObserver(mide); ob.observe(el); return () => ob.disconnect();
  }, [dep]);
  return <svg className="jd-lineas" aria-hidden="true" ref={yo}>{l.map((x, i) => <g key={i} data-pagado={x.pagado || undefined} style={{ "--i": i }}><path d={x.d} pathLength="1" className={x.raiz ? "jd-raiz" : "jd-guia"} />{x.fin && <circle cx={x.fin[0]} cy={x.fin[1]} r="4" />}</g>)}</svg>;
}
function Lamina({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero, dias, meses } = estudio, e = f.e, riego = useRiego(e, estudio.quieto), G = useMemo(() => (e ? geometria(e, 340, 0) : null), [e]);
  if (!e) return <main className="jd-sala"><SinFicha f={f} estudio={estudio} ir={ir} className="jd-nada" /></main>;
  const en = (k) => G.punto(G.g * k), C = (k, guia) => <div data-guia={guia}><Campo f={f} k={k} estudio={estudio} /></div>, Ancla = ({ k, p }) => <circle data-ancla={k} cx={p.x} cy={p.y} r="2" className="jd-ancla" />;
  return <main className="jd-sala"><div className="jd-ficha" data-testid="ficha">
    <header><button type="button" className="jd-boton jd-cuadro" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><h1>{e.cliente}</h1><p><b>{cuando(e, t)}</b>{e.tipoNombre}{e.fecha ? `, ${dias[e.semana]} ${e.dia} ${t("de", "")} ${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}` : ""}</p><Guardar f={f} estudio={estudio} className="jd-guardar" /></header>
    <article className="jd-lamina" data-riega={riego > 0 || undefined}><Lineas dep={`${e.parte}${e.equipo.map((p) => p.id + p.pagado)}${e.falta > 0}`} />
      <div className="jd-papel"><div className="jd-datos">{C("client_name", "punta")}{C("venue", "alta")}<div className="jd-dos" data-guia="media"><Campo f={f} k="event_date" estudio={estudio} /><Campo f={f} k="event_time" estudio={estudio} /></div><div className="jd-dos" data-guia="baja"><Campo f={f} k="guests_count" estudio={estudio} /><Campo f={f} k="package_type" estudio={estudio} /></div>{C("client_phone")}{C("client_email")}</div>
        <div className="jd-especimen"><svg viewBox="-190 -440 380 446" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><Planta e={e} alto={340} fantasma /><Ancla k="punta" p={en(1)} /><Ancla k="alta" p={en(.74)} /><Ancla k="media" p={en(.45)} /><Ancla k="baja" p={en(.2)} /><Ancla k="meta" p={e.falta > 0 ? G.punto(1) : en(.88)} /><Ancla k="base" p={{ x: 0, y: 2 }} /></svg>{riego > 0 && <span className="jd-riega-aqui" key={riego}><Riego x={0} y={0} alto={330} flor={G.lista && [0, 60]} color={tonoDe(e)[2]} /></span>}<i className="jd-cinta" /></div>
        <div className="jd-lado"><div className="jd-cuenta" data-guia="meta"><p className="jd-debe">{e.falta > 0 ? t("Debe", "Owes") : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")}<strong>{dinero(e.falta > 0 ? e.falta : e.total)}</strong></p><p>{t("Pagó", "Paid")} <b>{dinero(e.pagado)}</b> {t("de", "of")} <b>{dinero(e.total)}</b></p><p>{t("Te queda", "You keep")} <b>{dinero(f.queda)}</b></p><Cobro estudio={estudio} e={e} /><Acciones f={f} estudio={estudio} cual={["pagado", "editar"]} /></div><Campo f={f} k="notes" estudio={estudio} /><div className="jd-tramites"><Mensaje f={f} estudio={estudio} /><Acciones f={f} estudio={estudio} cual={["pdf", "borrar"]} /></div></div></div>
      <div className="jd-gente"><h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} persona={(p, bot) => <><b>{p.nombre}</b><small>{p.rol}</small><span className="b-dinero">{dinero(p.pago)}</span>{bot}</>} /></div>
      <div className="jd-hondo"><section><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></section><section><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></section></div>
    </article></div></main>;
}

// ── equipo: una maceta por persona; lo que le debes son sus hojas marchitas ──
const FORMA_HOJA = "M0 0C24-16 25-62 0-88-25-62-24-16 0 0Z", ANGULOS = [-84, 84, -62, 62, -42, 42, -22, 22, 0], TINTAS = ["#ff6a4d", "#7a4fd0", "#17907f", "#4a6be0", "#d9662a", "#a83f7a"];
function Maceta({ p, i }) {
  const secas = p.debe > 0 ? entre(1, Math.round((9 * p.debe) / (p.debe + p.pagado)), 8) : 0, [brota, setBrota] = useState(false); useEffect(() => { const x = requestAnimationFrame(() => setBrota(true)); return () => cancelAnimationFrame(x); }, []);
  return <svg viewBox="0 0 260 262" className="jd-maceta" aria-hidden="true" style={{ "--m": TINTAS[i % 6], "--d": `${(i % 8) * 60}ms` }}>
    {ANGULOS.map((a, k) => { const alto = 104 - Math.abs(a) * .62, sana = brota && k >= secas, seca = brota && k < secas; return <g key={a} transform={`translate(${130 + a * .34} 138)`}><g transform={`rotate(${a * .8})`}><g className="jd-hoja" data-on={sana || undefined} style={{ "--i": k }}><path d={`M0 0V${-alto * .6}`} className="jd-tallito" /><g transform={`translate(0 ${-alto * .36})`}><path d={FORMA_HOJA} className={k % 2 ? "jd-h1" : "jd-h3"} /><path d="M0 0V-76" className="jd-nervio" /></g></g></g>
      <g className="jd-marchita" data-on={seca || undefined} style={{ "--i": k }}><path d={`M0 0Q${a * .3} ${-44 - k * 3} ${a * .62} ${-34 - k * 4}`} className="jd-tallito" /><g transform={`translate(${a * .62} ${-34 - k * 4}) rotate(${a < 0 ? -146 + k * 5 : 146 - k * 5}) scale(.74)`}><path d={FORMA_HOJA} /><path d="M0 0V-70" className="jd-nervio" /></g></g></g>; })}
    <g className="jd-hoja" data-on={(brota && !secas && p.pagado > 0) || undefined} style={{ "--i": 10 }}><g transform="translate(130 66) scale(.72)"><Flor forma="gerbera" tono={[TINTAS[(i + 1) % 6], TINTAS[(i + 1) % 6], "#ffd55c"]} /></g></g>
    <path d="M62 150H198L186 246Q184 256 174 256H86Q76 256 74 246Z" className="jd-barro" /><path d="M65 172L80 186 95 172 110 186 125 172 140 186 155 172 170 186 185 172 194 180" className="jd-greca" /><rect x="50" y="130" width="160" height="26" rx="8" className="jd-barro jd-borde" />
    <circle cx="130" cy="217" r="27" className="jd-sello" />{!p.foto && <text x="130" y="227" className="jd-letra">{inicial(p.nombre)}</text>}{p.foto && <image href={p.foto} x="105" y="192" width="50" height="50" preserveAspectRatio="xMidYMid slice" style={{ clipPath: "circle(25px at 25px 25px)" }} />}</svg>;
}
function Macetas({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null);
  return <main className="jd-sala jd-vivero"><div className="jd-cab"><h1>{t("Equipo", "Team")}</h1><p>{debeEquipo > 0 ? <>{t("Debes", "You owe")} <b>{dinero(debeEquipo)}</b></> : t("Todos pagados", "Everyone is paid")}</p>{debeEquipo > 0 && <button type="button" className="jd-boton jd-fuerte" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="jd-boton" onClick={s.nuevo} data-testid="socio-nuevo"><Plus size={18} aria-hidden="true" />{t("Agregar a alguien", "Add someone")}</button></div>
    <div className="jd-repisa" data-pocos={equipo.length < 5 || undefined}>{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)), abierto = ver === p.id; return <article key={p.id} data-testid={`socio-${p.id}`}><Maceta p={p} i={i} />
      <div className="jd-ficha-p"><header><h2>{p.nombre}<small>{p.rol}</small></h2><button type="button" className="jd-icono" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={17} /></button><button type="button" className="jd-icono" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={17} /></button></header>
        {abierto ? <ul>{suyos.slice(0, 40).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{alReves(e.fecha)} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul> : <><p className="jd-debe">{p.debe > 0 ? t("Le debes", "You owe") : t("Al día", "All paid")} {p.debe > 0 && <strong>{dinero(p.debe)}</strong>}</p><p className="jd-suave">{t(`${p.eventos} eventos, ${dinero(p.pagado)} pagados`, `${p.eventos} events, ${dinero(p.pagado)} paid`)}</p></>}
        <footer>{p.debe > 0 && <button type="button" className="jd-boton jd-fuerte" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}{suyos.length > 0 && <button type="button" className="jd-boton" onClick={() => setVer(abierto ? null : p.id)} aria-expanded={abierto} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}<Asignar estudio={estudio} socio={p} /></footer></div></article>; })}</div>
    {!equipo.length && <button type="button" className="jd-nada" onClick={s.nuevo}><Brote /><span>{t("Agrega a tu equipo", "Add your team")}</span></button>}{s.formulario}</main>;
}

// ── metas: el árbol del año, una rama por mes; se llena de hojas y da flor al llegar ──
const FRUTOS = { ventas: ["peonia", ["#ff6a4d", "#dd4530", "#ffd55c"]], ganancias: ["lirio", ["#7a4fd0", "#5b35ab", "#ffc94a"]], gastos: ["margarita", ["#ffab2e", "#ec8110", "#8d3a1f"]] };
function Arbol({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio, caja = useRef(null), [W, H] = useMedida(caja), tope = Math.max(1, ...m.meses.map((x) => x.va)), [forma, tono] = FRUTOS[m.tipo], [crece, setCrece] = useState(false); useEffect(() => { const x = setTimeout(() => setCrece(true), 60); return () => clearTimeout(x); }, []);
  const cx = W / 2, fila = (H - 26) / 6, ancho = entre(150, W * .14, 260), parte = m.gastos ? 1 : entre(0, m.parte, 1);
  const ramas = useMemo(() => m.meses.map((x, i) => {
    const s = i < 6 ? -1 : 1, j = i % 6, r = azar(i * 97 + 11), y = 14 + (j + .5) * fila, y0 = Math.min(H - 40, y + fila * (.55 + j * .1) + 26), xf = cx + s * (W / 2 - ancho - 46), x0 = cx + s * (6 + j * 2.4), P = [[x0, y0], [x0 + (xf - x0) * .3, y0 - 8], [x0 + (xf - x0) * .6, y + 6 + r() * 14], [xf, y]], punto = (v) => { const u = 1 - v, b = [u * u * u, 3 * u * u * v, 3 * u * v * v, v * v * v]; return [0, 1].map((k) => b.reduce((a, q, z) => a + q * P[z][k], 0)); }, n = Math.round(entre(9, Math.abs(xf - x0) / 30, 18));
    return { s, y, d: `M${P[0]}C${P[1]} ${P[2]} ${P[3]}`, fin: P[3], grosor: 13 - (5 - j) * 1.2, hojas: Array.from({ length: n }, (_, k) => { const v = .16 + (k * .82) / (n - 1), [a, b] = punto(v), arriba = k % 2; return { v: (k + 1) / n, a, b, g: s * (arriba ? 34 + r() * 26 : 118 + r() * 30), l: entre(24, fila * .34, 46) * (.8 + r() * .35) }; }) };
  }), [m.meses, W, H, fila, ancho, cx]);
  const lleno = (x) => (m.gastos ? x.va / tope : entre(0, x.parte, 1));
  return <main className="jd-arboleda"><div className="jd-cab"><h1>{t("Metas", "Goals")}</h1><Pasa antes={() => m.setYear(m.year - 1)} sig={() => m.setYear(m.year + 1)} tAntes={t("Año anterior", "Previous year")} tSig={t("Año siguiente", "Next year")} dAntes="meta-ant" dSig="meta-sig"><h2 data-testid="meta-year">{m.year}</h2></Pasa><span className="b-alcance">{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</span></div>
    <div className="jd-arbol" ref={caja} data-tipo={m.tipo}>{W > 0 && <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden="true"><path d={`M${cx - 44} ${H + 12}C${cx - 20} ${H - 40} ${cx - 25} ${H * .5} ${cx - 7} ${fila * .8}Q${cx} ${fila * .7} ${cx + 7} ${fila * .8}C${cx + 25} ${H * .5} ${cx + 20} ${H - 40} ${cx + 44} ${H + 12}Z`} className="jd-tronco" />{ramas.map((r, i) => <path key={i} d={r.d} pathLength="1" className="jd-ramota" style={{ strokeWidth: r.grosor, "--g": crece ? 1 : 0, "--i": i % 6 }} />)}<path d={`M${cx} ${H}V${fila * .9}`} pathLength="1" className="jd-savia" style={{ "--g": crece ? parte : 0 }} />
      <g transform={`translate(${cx} ${fila * .8}) scale(${entre(.4, fila / 200, .8)})`}>{[-58, 58, -20, 20].map((g, i) => <g key={g} transform={`rotate(${g})`}><g className="jd-hoja" data-on={crece || undefined} style={{ "--i": 12 + i }}><path d={FORMA_HOJA} className={i % 2 ? "jd-h1" : "jd-h3"} /></g></g>)}{!m.gastos && <g transform="translate(0 -70)"><Flor forma={forma} tono={tono} abierta={crece && m.parte >= 1} /></g>}</g>
      {ramas.map((r, i) => { const x = m.meses[i], v = lleno(x); return <g key={i}>{r.hojas.map((h, k) => <g key={k} transform={`translate(${h.a.toFixed(1)} ${h.b.toFixed(1)}) rotate(${h.g.toFixed(0)}) scale(${(h.l / 88).toFixed(2)})`}><path d={FORMA_HOJA} className="jd-hueca" /><g className="jd-hoja" data-on={(crece && v >= h.v - .001) || undefined} style={{ "--i": k }}><path d={FORMA_HOJA} className={k % 2 ? "jd-h1" : "jd-h3"} /></g></g>)}{!m.gastos && <g transform={`translate(${r.fin[0]} ${r.fin[1]}) scale(${entre(.42, fila / 190, .8)})`}><Flor forma={forma} tono={tono} abierta={crece && x.llego} /></g>}</g>; })}</svg>}
      {W > 0 && <ol>{m.meses.map((x, i) => <li key={x.mes} className="b-angosta" data-lado={i < 6 ? "a" : "b"} data-actual={x.actual || undefined} style={{ top: ramas[i].y, width: ancho }}><h3>{x.nombre}</h3><strong>{redondo(x.va)}</strong>{!m.gastos && <span>{t("de", "of")} <Cifra valor={x.meta} al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} /></span>}</li>)}</ol>}
      <section className="jd-letrero"><strong>{m.gastos ? t("Gastado", "Spent") : `${Math.round(m.parte * 100)} %`}</strong><b>{redondo(m.va)}</b>{!m.gastos && <p>{t("de", "of")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></p>}{!m.gastos && m.anual > 0 && m.falta > 0 && <p>{t("Faltan", "Left:")} {redondo(m.falta)}</p>}</section></div></main>;
}

// ── ajustes y demás páginas: una jardinera; las pestañas son estacas clavadas en su tierra ──
const SURTIDO = { datos: 0, apariencia: 1, actualizaciones: 2 }, ICONOS = [Heart, Crown, PartyPopper, Briefcase, Monitor, CalendarDays], COLORES = ["#be185d", "#7e22ce", "#c2410c", "#1d4ed8", "#0f766e", "#475569"];
function Jardinera({ pagina, vista, aqui, secciones }) {
  const hoja = useRef(null), caja = useRef(null), [W] = useMedida(caja), hay = vista === "ajustes", s = SURTIDO[vista] ?? 0;
  return <main className="jd-pagina" data-vista={vista}><div className="jd-cab"><h1>{aqui?.nombre}</h1></div>
    <div className="jd-cajon" ref={caja}>{hay ? <div className="jd-estacas" role="tablist">{secciones.lista.map((x, i) => <button key={x.id} type="button" role="tab" aria-selected={secciones.activa === x.id} onClick={() => { secciones.elegir(x.id); hoja.current?.scrollTo(0, 0); }} data-testid={`pestana-${x.id}`} style={{ "--i": i }}><Brote className="jd-brotecito" />{x.Icono && <x.Icono size={18} aria-hidden="true" />}<span>{x.titulo}</span></button>)}</div>
      : <svg className="jd-hilera" width={W} height="150" viewBox={`0 -150 ${W || 1} 150`} aria-hidden="true">{W > 0 && Array.from({ length: Math.max(1, Math.floor((W - 270) / 118)) }, (_, i) => { const k = (i * 5 + s * 2) % 6, total = 100; return <g key={i} transform={`translate(${330 + i * ((W - 390) / Math.max(1, Math.floor((W - 270) / 118) - 1))} 0) scale(.42)`}><Planta e={{ id: `${vista}${i}`, Icono: ICONOS[k], color: COLORES[k], total, falta: 0, parte: 1, equipo: [] }} alto={200 + ((i * 53) % 90)} dx={((i * 31) % 50) - 25} d={i * 45} /></g>; })}</svg>}
      <div className="jd-mantillo" aria-hidden="true" /><div className="jd-hoja" ref={hoja}>{pagina}</div></div></main>;
}
