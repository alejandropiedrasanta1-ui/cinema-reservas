// Las otras pantallas de Gravedad: tubos (reservas), la esfera gigante (una reserva), vasos (equipo) y el tanque del año (metas).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, Lugares, Mensaje, SinFicha, useSocios } from "../base/piezas";
import { Motor, tonos } from "./motor";

export const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : e.dias === -1 ? t("Ayer", "Yesterday") : t(`Hace ${-e.dias} días`, `${-e.dias} days ago`));
const tinte = (color, oscuro, tenue) => { const c = tonos(color, oscuro, tenue); return { "--agua": c.agua, "--cresta": c.cresta, "--borde": c.borde }; };

/** [ref, { w, h }] del elemento, al día cuando cambia la ventana. */
export function useTamano() {
  const ref = useRef(null), [m, setM] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => { const el = ref.current, mide = () => setM((a) => (a.w === el.clientWidth && a.h === el.clientHeight ? a : { w: el.clientWidth, h: el.clientHeight })); mide(); const o = new ResizeObserver(mide); o.observe(el); return () => o.disconnect(); }, []);
  return [ref, m];
}
/** Líquido dentro de lo que sea (llena a su padre): sube o baja hasta n (0 a 1) y hace olas cada vez que cambia. */
const Agua = ({ n }) => <span className="gr-agua" aria-hidden="true" style={{ "--n": n }}><i>{n > 0 && <b key={Math.round(n * 1000)} />}</i></span>;

// ── reservas: una gradilla de tubos ──
export function Lista({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(36), { t, dias, meses, redondo, oscuro, hoy } = estudio, vistos = l.resultados.slice(0, n), pocos = vistos.length <= 9;
  return <>
    <header className="gr-cab"><h1>{t("Reservas", "Bookings")}</h1><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></header>
    <div className="gr-gradilla" data-pocos={pocos || undefined} style={{ "--cuantos": Math.max(vistos.length, 1) }}>{vistos.map((e, i) => { const cancelada = e.estado === "Cancelado", anio = e.fecha && e.fecha.slice(0, 4) !== hoy.slice(0, 4) ? ` ${e.fecha.slice(0, 4)}` : "";
      return <button key={e.id} type="button" className="gr-tubo" style={{ ...tinte(e.color, oscuro, e.pasado && e.falta <= 0), "--i": Math.min(i, 24) }} data-cancelada={cancelada || undefined} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${e.fecha.split("-").reverse().join("/")}` : t("sin fecha", "no date")} ${e.hora}, ${cuando(e, t)}, ${cancelada ? t("cancelada", "cancelled") : e.falta > 0 ? t(`faltan ${redondo(e.falta)}`, `${redondo(e.falta)} left`) : t("pagado", "paid")}`}>
        <span className="gr-vidrio"><Agua n={cancelada ? 0 : e.parte} /><span className="gr-fecha">{e.fecha ? <><small>{dias[e.semana].slice(0, 3)}</small><b>{e.dia}</b><small>{meses[+e.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase()}{anio}</small></> : <small>{t("Sin fecha", "No date")}</small>}</span><e.Icono className="gr-icono" aria-hidden="true" /></span>
        <span className="gr-pie"><strong>{e.cliente}</strong><span>{e.lugar || e.tipoNombre}</span><span>{e.hora ? `${e.hora}, ` : ""}{cuando(e, t).toLowerCase()}</span><em className="gr-falta" data-pagado={e.falta <= 0 || cancelada || undefined}>{cancelada ? t("Cancelada", "Cancelled") : e.falta > 0 ? redondo(e.falta) : t("Pagado", "Paid")}</em></span></button>; })}</div>
    {!vistos.length && <p className="gr-nada">{t("Nada con ese filtro", "Nothing matches")}</p>}
    {l.resultados.length > n && <button type="button" className="gr-bot gr-mas" onClick={() => setN((x) => x + 36)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}
  </>;
}

// ── una reserva: la esfera gigante, cortada por el borde ──
export function Ficha({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero, dias, meses, quieto, oscuro } = estudio, e = f.e, [caja, { w, h }] = useTamano(), lienzo = useRef(null), [motor] = useState(() => new Motor()), hay = !!e;
  useEffect(() => () => motor.cierra(), [motor]);
  useLayoutEffect(() => {
    if (!w || !hay) return; const r = (h - 72) * .515, lugar = { x: r * .52, y: 72 + (h - 72) * .505, r };
    motor.pon(lienzo.current, { g: { w, h, izq: 0, der: w, suelo: h * 3, techo: 0, lugar, x: () => -r }, datos: [{ id, dia: 1, r, nivel: e.parte, tono: tonos(e.color, oscuro), escala: true }], sel: id, quieto, oscuro });
  }, [motor, w, h, hay, id, e?.parte, e?.color, quieto, oscuro]);
  if (!e) return <main className="gr-ficha" ref={caja}><SinFicha f={f} estudio={estudio} ir={ir} className="gr-nada" /></main>;
  return <main className="gr-ficha" ref={caja} data-pagado={e.falta <= 0 || undefined}>
    <canvas ref={lienzo} aria-hidden="true" />
    <section className="gr-dentro" style={{ "--y": e.parte >= .45 ? Math.max(.5, 1.2 - e.parte) : Math.min(.5, .8 - e.parte) }} aria-label={t("Pagos", "Payments")}>
      <p className="gr-tira"><e.Icono size={22} aria-hidden="true" /><b>{e.tipoNombre}</b></p>
      <div className="gr-cuanto" key={e.falta > 0 ? "falta" : "ya"}><span>{e.falta > 0 ? t("Faltan", "Left") : t("Pagado", "Paid")}</span><strong>{dinero(e.falta > 0 ? e.falta : e.total)}</strong></div>
      {e.falta > 0 && <p><b>{dinero(e.pagado)}</b> {t("de", "of")} {dinero(e.total)}</p>}
      <Cobro estudio={estudio} e={e} />
      <p>{t("Te queda", "You keep")} <b>{dinero(f.queda)}</b></p>
    </section>
    <div className="gr-lado"><div className="gr-hoja" data-testid="ficha">
      <header className="gr-cab"><button type="button" className="gr-redondo" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><h1>{e.cliente}</h1><Guardar f={f} estudio={estudio} className="gr-bot" /></header>
      <p className="gr-cuando">{e.fecha && <b>{dias[e.semana]} {e.dia} {meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}</b>}<span>{cuando(e, t)}</span></p>
      <div className="gr-campos">{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</div>
      <div className="gr-botones"><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /></div>
      <h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} persona={(p, bot) => <><span className="gr-gota"><Agua n={p.pagado ? 1 : 0} /><b aria-hidden="true">{p.nombre.split(" ").map((x) => x[0]).slice(0, 2).join("")}</b></span><strong>{p.nombre}</strong><small>{p.rol}</small><span className="b-dinero">{dinero(p.pago)}</span>{bot}</>} />
      <h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} />
      <h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} />
    </div></div>
  </main>;
}

// ── equipo: vasos comunicantes. El nivel es lo que le debes a cada quien ──
// [silueta en una caja de 200 × 320, altura de la cifra en %, ancho que le cabe]; todas bajan por el mismo cuello al tubo
const VASOS = [
  ["M62 6H138V120C138 150 176 168 176 218C176 268 140 294 114 294V326H86V294C60 294 24 268 24 218C24 168 62 150 62 120Z", 67, 70],
  ["M42 6H158V262C158 282 138 294 118 294H114V326H86V294H82C62 294 42 282 42 262Z", 50, 52],
  ["M14 6H186L128 262C124 280 118 288 114 294V326H86V294C82 288 76 280 72 262Z", 24, 56],
  ["M60 6H140V44C140 62 176 74 176 104C176 134 144 140 144 160C144 180 176 190 176 224C176 262 144 294 114 294V326H86V294C56 294 24 262 24 224C24 190 56 180 56 160C56 140 24 134 24 104C24 74 60 62 60 44Z", 68, 70],
];
export function Equipo({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, redondo, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null), max = Math.max(1, ...equipo.map((p) => p.debe));
  return <>
    <header className="gr-cab"><h1>{debeEquipo > 0 ? <>{t("Debes", "You owe")} <em>{redondo(debeEquipo)}</em></> : t("Equipo al día", "All paid")}</h1>{debeEquipo > 0 && <button type="button" className="gr-bot gr-fuerte" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="gr-bot" onClick={s.nuevo} data-testid="socio-nuevo">{t("Agregar a alguien", "Add someone")}</button></header>
    <div className="gr-vasos" data-debe={debeEquipo > 0 || undefined}>{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)), n = p.debe > 0 ? .12 + .8 * p.debe / max : 0, [forma, alto, ancho] = VASOS[i % VASOS.length], linea = (294 - 288 * n) / 3.2, y = p.debe > 0 && Math.abs(alto - linea) < 9 ? linea + 10 : alto, cifra = p.debe > 0 ? redondo(p.debe) : t("Al día", "Paid"), borde = forma.replace("V326H86V294", "V328M86 328V294").replace("Z", `L${/^M(\d+ \d+)/.exec(forma)[1]}`);
      return <article key={p.id} data-testid={`socio-${p.id}`} data-debe={p.debe > 0 || undefined} style={{ "--i": Math.min(i, 12) }}>
        <header><h2>{p.foto && <img src={p.foto} alt="" />}{p.nombre}</h2><p>{p.rol || t(`${p.eventos} eventos`, `${p.eventos} events`)}</p></header>
        <div className="gr-vaso"><svg viewBox="0 0 200 320" aria-hidden="true"><clipPath id={`gr-v${i}`}><path d={forma} /></clipPath><path d={forma} className="gr-v-vidrio" /><g clipPath={`url(#gr-v${i})`}><g className="gr-v-agua" style={{ transform: `translateY(${(debeEquipo > 0 ? 294 - 288 * n : 332).toFixed(1)}px)` }}><path key={Math.round(n * 1000)} d="M-200 0Q-175 -14 -150 0T-100 0T-50 0T0 0T50 0T100 0T150 0T200 0T250 0T300 0T350 0T400 0V340H-200Z" /></g></g><path d={borde} className="gr-v-borde" /></svg>
          <strong style={{ top: `${y}%`, "--cabe": ancho / cifra.length }}>{cifra}</strong></div>
        <span className="gr-canal" aria-hidden="true" />
        <footer>{p.debe > 0 && <button type="button" className="gr-bot gr-fuerte" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}{suyos.length > 0 && <button type="button" className="gr-bot" onClick={() => setVer(ver === p.id ? null : p.id)} aria-expanded={ver === p.id} data-testid={`socio-eventos-${p.id}`}>{t(`${p.eventos} eventos`, `${p.eventos} events`)}</button>}
          <span><button type="button" className="gr-redondo" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={16} /></button><button type="button" className="gr-redondo" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={16} /></button><Asignar estudio={estudio} socio={p} /></span><small>{dinero(p.pagado)} {t("ya pagados", "already paid")}</small></footer>
        {ver === p.id && <ul>{suyos.slice(0, 30).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}><b>{e.fecha.split("-").reverse().slice(0, 2).join("/")}</b> {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>}
      </article>; })}</div>
    {!equipo.length && <button type="button" className="gr-hueca" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button>}{s.formulario}
  </>;
}

// ── metas: el tanque del año alimenta doce tubos ──
export function Metas({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio, linea = 100 * (1 - Math.min(1, m.parte)), top = `${m.gastos || !m.anual ? 50 : m.parte > .5 ? Math.max(50, linea + 23) : Math.min(50, linea - 23)}%`, max = Math.max(1, ...m.meses.map((x) => x.va));
  return <>
    <header className="gr-cab"><button type="button" className="gr-redondo" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><h1 data-testid="meta-year">{m.year}</h1><button type="button" className="gr-redondo" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button><span className="b-alcance">{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</span></header>
    <section className="gr-deposito" data-gastos={m.gastos || undefined} data-llego={(m.anual > 0 && m.va >= m.anual) || undefined}>
      <div className="gr-tanque"><Agua n={m.gastos ? 1 : Math.min(1, m.parte)} />{!m.gastos && <span className="gr-escala" aria-hidden="true">{[100, 75, 50, 25].map((x) => <i key={x}>{x} %</i>)}</span>}
        <div className="gr-lectura" style={{ top }}><strong>{redondo(m.va)}</strong>{m.gastos ? <p>{t("Gastado este año", "Spent this year")}</p> : <p>{t("de", "of")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" />{m.anual > 0 && m.falta > 0 && <span className="gr-falta">{t("Faltan", "Left")} {redondo(m.falta)}</span>}</p>}</div>
        {!m.gastos && m.anual > 0 && <b className="gr-pct" style={{ top }}>{Math.round(m.parte * 100)} %</b>}</div>
      <div className="gr-tubos">{m.meses.map((x) => <div key={x.mes} className="b-angosta" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--i": x.mes }}><span className="gr-probeta" aria-hidden="true"><Agua n={m.gastos ? x.va / max : Math.min(1, x.parte)} /></span><b>{x.nombre.slice(0, 3)}</b><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} vacio={t("Meta", "Goal")} al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</div>)}</div>
    </section>
  </>;
}
