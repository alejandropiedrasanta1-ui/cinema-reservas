// La agenda: tres rieles según lo cobrado. Las tiras cuelgan en orden de fecha y cambian de riel cuando pagan.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRecordado } from "../useEstudio";
import { Codigo, cuando, Cuenta, Impresora, Pinza, R } from "./papel";
import { mece } from "./pendulo";

const BARRA = 44, rielDe = (e) => (e.falta <= 0 ? 2 : e.pagado > 0 ? 1 : 0);
/** Dónde cuelga cada tira. Los rieles vacíos ceden su alto; con muchas en uno, las tiras se vuelven angostas. */
function coloca(eventos, W, H) {
  const rieles = [0, 1, 2].map((r) => eventos.filter((e) => rielDe(e) === r)), llenos = rieles.filter((l) => l.length).length;
  const vacio = llenos ? Math.max(BARRA + 46, H * .14, llenos < 3 ? (H - 580 * llenos) / (3 - llenos) : 0) : H / 3, lleno = llenos ? (H - vacio * (3 - llenos)) / llenos : 0, pos = new Map(), barras = [];
  let y = 0;
  rieles.forEach((l, r) => {
    const alto = l.length ? lleno : vacio, n = l.length, h = alto - BARRA - 6; barras.push({ y, alto });
    const ideal = Math.min(420, Math.max(124, h * .76)), paso = n > 1 ? Math.min(ideal + 12, (W - ideal) / (n - 1)) : 0, fina = n > 1 && W / n < 112, w = fina ? Math.min(58, Math.max(30, W / n - 5)) : Math.min(ideal, n ? W / n - 6 : ideal), s = fina ? Math.min(w + 5, (W - w) / (n - 1)) : Math.min(paso, w + 12);
    const xs = l.map((e) => ((e.dia - 1) / 30) * (W - w));
    for (let i = 1; i < n; i++) xs[i] = Math.max(xs[i], xs[i - 1] + s);
    for (let i = n - 1; i >= 0; i--) xs[i] = Math.min(xs[i], i < n - 1 ? xs[i + 1] - s : W - w);
    l.forEach((e, i) => pos.set(e.id, { x: xs[i], y: y + BARRA - 22, w, h, r, fina })); y += alto;
  });
  return { pos, barras, rieles };
}

function useMedida() {
  const ref = useRef(null), [m, setM] = useState(null);
  useLayoutEffect(() => { const el = ref.current, mide = () => setM((a) => (a && a.w === el.clientWidth && a.h === el.clientHeight ? a : { w: el.clientWidth, h: el.clientHeight })); mide(); const o = new ResizeObserver(mide); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, m];
}

export default function Agenda({ estudio, abrir, nueva }) {
  const { t, eventos, dias, meses, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, redondo, quieto } = estudio, [sel, setSel] = useRecordado("comandas-sel", null);
  const e = eventos.find((x) => x.id === sel) || eventos.find((x) => x.id === proximo?.id) || eventos[0] || null, clave = mes.year * 12 + mes.month;
  const [ref, m] = useMedida(), d = useMemo(() => (m ? coloca(eventos, m.w, m.h) : null), [eventos, m]), previo = useRef(null);
  useLayoutEffect(() => {
    if (!d) return;
    const a = previo.current, otroMes = a?.clave !== clave, otraMedida = a && (a.w !== m.w || a.h !== m.h), dir = !a || clave >= a.clave ? 1 : -1; previo.current = { clave, w: m.w, h: m.h, pos: d.pos };
    if (quieto || (otraMedida && !otroMes)) return;
    let i = 0; const cada = Math.min(34, 380 / Math.max(1, d.pos.size));
    for (const el of ref.current.querySelectorAll(".cm-tira")) {
      const p = d.pos.get(el.dataset.id), q = otroMes ? null : a.pos.get(el.dataset.id), fin = { translate: `${p.x}px ${p.y}px`, scale: 1 };
      if (!q) { el.animate([{ translate: `${p.x + dir * (m.w + 60)}px ${p.y}px` }, fin], { duration: 560, delay: i * cada, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }); mece(el, dir * (95 + (i % 3) * 26), .1 + i * cada / 1000); i++; continue; }      // llegan corriendo por el riel y frenan
      if (q.r === p.r && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) + Math.abs(q.h - p.h) < 1) continue;
      const x0 = q.x + (q.w - p.w) / 2, ini = { translate: `${x0}px ${q.y}px`, scale: q.h / p.h };
      if (q.r === p.r) { el.animate([ini, fin], { duration: 460, easing: "cubic-bezier(.65,0,.35,1)" }); continue; }
      el.dataset.vuela = ""; mece(el, 170, .74);                                                                  // se arranca, vuela a su riel nuevo y la sellan
      el.animate([ini, { translate: `${(x0 + p.x) / 2}px ${Math.min(q.y, p.y) - 34}px`, scale: 1.22, offset: .4 }, { translate: `${p.x}px ${p.y}px`, scale: 1.1, offset: .86 }, fin], { duration: 860, easing: "cubic-bezier(.65,0,.35,1)" }).onfinish = () => { delete el.dataset.vuela; el.dataset.recien = ""; };
    }
  }, [d, clave, m, quieto, ref]);
  const NOMBRES = [t("Reservado", "Booked"), t("A medias", "Part paid"), t("Pagado", "Paid")];
  return <div className="cm-agenda">
    <div className="cm-cab"><button type="button" onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><button type="button" onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button><h2 data-testid="if-mes">{nombreMes} {mes.year}</h2>{!esMesActual && <button type="button" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}
      <p><span>{t("Cobrado", "Collected")}</span><b>{redondo(resumen.cobrado)}</b></p><p><span>{t("Falta", "Left")}</span><b>{redondo(resumen.falta)}</b></p></div>
    <div className="cm-rieles" ref={ref} role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)}>
      {d?.barras.map((b, r) => <div key={r} className="cm-riel" style={{ translate: `0 ${b.y}px`, height: b.alto }}><p><b>{NOMBRES[r]}</b><span>{d.rieles[r].length || ""}</span>{d.rieles[r].length > 0 && <em>{redondo(d.rieles[r].reduce((s, x) => s + (r ? x.pagado : x.total), 0))}</em>}</p>{!d.rieles[r].length && <span className="cm-libres" aria-hidden="true">{Array.from({ length: Math.max(3, Math.floor(m.w / 170)) }, (_, i) => <Pinza key={i} />)}</span>}</div>)}
      {d && eventos.map((x) => { const p = d.pos.get(x.id); return <button key={x.id} type="button" className="cm-tira" data-id={x.id} data-testid={`ev-${x.id}`} data-fina={p.fina || undefined} data-pasado={x.pasado || undefined} aria-pressed={x.id === e?.id} style={{ translate: `${p.x}px ${p.y}px`, width: p.w, height: p.h }}
        onClick={() => (x.id === e?.id ? abrir(x.id) : setSel(x.id))} onPointerEnter={(v) => !quieto && mece(v.currentTarget, Math.max(-46, Math.min(46, (v.movementX || 3) * 7)))} aria-label={`${x.cliente}, ${x.tipoNombre}, ${dias[x.semana]} ${x.dia} ${x.hora}, ${NOMBRES[p.r]}, ${cuando(x, t)}`}>
        <Pinza /><span className="cm-papel"><span className="cm-tira-dia"><span>{dias[x.semana].slice(0, 3)}</span><span>{x.hora}</span></span><b>{x.dia}</b><strong>{x.cliente}</strong><small>{x.tipoNombre}</small>{p.r < 2 && <Codigo v={x.parte} />}</span>{p.r === 2 && <span className="cm-sello">{t("Pagado", "Paid")}</span>}</button>; })}
    </div>
    <Impresora estudio={estudio} e={e} teclas={e ? <button type="button" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir reserva", "Open booking")}</button> : <button type="button" onClick={() => nueva()}>{t("Agregar evento", "Add event")}</button>}>
      {e ? <><header className="cm-tope"><span>{e.tipoNombre}</span><em>{cuando(e, t)}</em></header><div className="cm-fecha"><b>{e.dia}</b><span>{dias[e.semana]}<br />{meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}<br />{e.hora}</span></div><h3>{e.cliente}</h3>
        <div className="cm-detalle">{[[t("Lugar", "Venue"), e.lugar], [t("Invitados", "Guests"), e.invitados], [t("Paquete", "Package"), e.paquete], [t("Van", "Crew"), e.equipo.map((p) => p.nombre.split(" ")[0]).join(", ")]].filter((x) => x[1]).map(([n, v]) => <R key={n} n={n}>{v}</R>)}</div><Cuenta e={e} estudio={estudio} /></>
        : <div className="cm-blanco"><b>0</b><h3>{t(`${nombreMes} sin eventos`, `No events in ${nombreMes}`)}</h3></div>}
    </Impresora>
  </div>;
}
