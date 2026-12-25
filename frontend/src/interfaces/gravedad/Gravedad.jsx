// Gravedad: cada evento es una esfera con peso. Su tamaño es el precio y el líquido que lleva dentro, lo que ya te pagaron.
import "./gravedad.css";
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { CalendarRange, ChevronLeft, ChevronRight, MoveDown, Plus, X } from "lucide-react";
import { Marca } from "../Marco";
import { diasDelMes, iso, useRecordado } from "../useEstudio";
import { Cobro, IrA, Nueva, useMenu } from "../base/piezas";
import { lim, Motor, tonos } from "./motor";
import { cuando, Equipo, Ficha, Lista, Metas, useTamano } from "./Pantallas";

export default function Gravedad(p) {
  const { estudio, vista, id, ir, nueva } = p, { t, quieto } = estudio, menu = useMenu(estudio), clave = vista === "ficha" ? `ficha ${id}` : vista;
  // al cambiar de pantalla sube el líquido, se cambia lo de abajo cuando ya está tapado, y baja
  const [puesta, setPuesta] = useState(clave), [ola, setOla] = useState(0), nav = useRef(null), canica = useRef(0);
  useEffect(() => {
    if (puesta === clave) return undefined; if (quieto) { setPuesta(clave); return undefined; }
    setOla((n) => n + 1); const a = setTimeout(() => setPuesta(clave), 190); return () => clearTimeout(a);
  }, [clave, puesta, quieto]);
  useEffect(() => { if (!ola) return undefined; const a = setTimeout(() => setOla(0), 520); return () => clearTimeout(a); }, [ola]);
  // la canica rueda por el riel hasta quedar debajo de la pantalla elegida
  useLayoutEffect(() => {
    const n = nav.current, pon = () => { const b = n.querySelector("[aria-current]"); if (!b) return; const x = b.offsetLeft + b.offsetWidth / 2; canica.current = x; n.style.setProperty("--x", `${x}px`); n.style.setProperty("--g", `${x / 9}rad`); };
    pon(); const o = new ResizeObserver(pon); o.observe(n); return () => o.disconnect();
  }, [vista]);
  return (
    <div className="gr" data-testid="if-gravedad">
      <Escena {...p} clave={clave} congelada={!quieto && puesta !== clave} />
      <header className="gr-riel">
        <Marca className="gr-marca" />
        <nav ref={nav} aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir} className="gr-ir" />)}<i className="gr-canica" aria-hidden="true"><b /></i></nav>
        <Nueva nueva={nueva} estudio={estudio} className="gr-nueva"><Plus size={18} strokeWidth={3} aria-hidden="true" />{t("Nueva reserva", "New booking")}</Nueva>
      </header>
      {ola > 0 && <div className="gr-marea" key={ola} aria-hidden="true"><i /><i /></div>}
    </div>
  );
}

const Escena = memo(function Escena({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t } = estudio, titulo = { datos: t("Datos", "Data"), apariencia: t("Apariencia", "Appearance"), actualizaciones: t("Actualizar", "Update") }[vista];
  if (vista === "agenda") return <Agenda {...{ estudio, abrir, nueva }} />;
  if (vista === "ficha") return <Ficha key={id} {...{ id, estudio, ir }} />;
  return <main className={`gr-sala gr-de-${vista}`} key={vista}>
    {vista === "lista" && <Lista {...{ estudio, abrir }} />}
    {vista === "equipo" && <Equipo {...{ estudio, abrir }} />}
    {vista === "metas" && <Metas estudio={estudio} />}
    {vista === "ajustes" && <Pendulo {...{ secciones, t }} />}
    {titulo && <div className="gr-boya"><i aria-hidden="true" /><h1>{titulo}</h1></div>}
    {pagina && <div className="gr-pecera"><div className="gr-pagina">{pagina}</div></div>}
  </main>;
}, (antes, ahora) => ahora.congelada);

/** Las pestañas de Ajustes cuelgan como un péndulo de Newton: la elegida llega, golpea y la de al lado sale. */
function Pendulo({ secciones, t }) {
  const { lista, activa, elegir } = secciones, i = lista.findIndex((s) => s.id === activa), [golpe, setGolpe] = useState({ n: 0, lado: 0 });
  return <div className="gr-pendulo" role="tablist" aria-label={t("Ajustes", "Settings")} style={{ "--lado": golpe.lado }}>{lista.map((s, k) => {
    const papel = !golpe.lado ? "" : k === i ? "llega" : k === i + golpe.lado ? "sale" : "";
    return <button key={s.id} type="button" role="tab" aria-selected={k === i} onClick={() => { if (k !== i) setGolpe({ n: golpe.n + 1, lado: k > i ? 1 : -1 }); elegir(s.id); }} data-testid={`pestana-${s.id}`} data-papel={papel || undefined}>
      <span className="gr-hilo" key={papel ? golpe.n : 0}><i className="gr-bola" aria-hidden="true">{s.Icono && <s.Icono size={26} strokeWidth={2.2} />}</i></span><span className="gr-letrero">{s.titulo}</span></button>;
  })}</div>;
}

// ── la agenda ──
function Agenda({ estudio, abrir, nueva }) {
  const { t, eventos, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, dinero, redondo, dias, hoy, quieto, oscuro } = estudio;
  const [sel, setSel] = useRecordado("gravedad-sel", undefined), [orden, setOrden] = useRecordado("gravedad-orden", false), [caja, { w, h }] = useTamano(), lienzo = useRef(null), [motor] = useState(() => new Motor()), mano = useRef(null), [abre, setAbre] = useState(0), muda = (d) => { setAbre(abre + 1); if (d) cambiarMes(d); else irHoy(); };
  const e = sel === null ? null : eventos.find((x) => x.id === sel) || (esMesActual && eventos.find((x) => x.id === proximo?.id)) || null;
  const n = diasDelMes(mes.year, mes.month), clave = `${mes.year}-${mes.month}`;

  // medidas: la elegida flota en una columna a la izquierda y el foso de las demás se corre a la derecha
  const col = Math.max(410, Math.round(w * .36)), suelo = h - 58, techo = 160, izq = e ? col : 0, a0 = izq + (e ? 20 : 44), paso = (w - 34 - a0) / n, x = (d) => a0 + (d - .5) * paso;
  const arriba = w > 1800 ? 172 : 146, alto = h - 232 - arriba - (w > 1800 ? 40 : 0), R = Math.max(70, Math.min(col * .44, alto / 2)), max = Math.max(1, ...eventos.map((q) => q.total));
  const peso = (q) => lim((q.total / max) ** .42, .56, 1), ancho = w - col, base = Math.min(Math.min(ancho, suelo - techo) * (eventos.length < 3 ? .38 : eventos.length < 5 ? .32 : .27), Math.sqrt(ancho * (suelo - techo) * .46 / Math.PI / Math.max(1, eventos.reduce((s, q) => s + peso(q) ** 2, 0))));
  const minimo = Math.min(47, Math.sqrt(ancho * (suelo - techo) * .6 / Math.PI / Math.max(1, eventos.length))), radio = (q) => Math.max(minimo, base * peso(q));
  // el letrero flota encima o se hunde debajo de la superficie: la línea del líquido no lo cruza
  const alza = (q) => { const l = 1 - 2 * q.parte; return radio(q) < 62 && q.id !== e?.id ? 0 : Math.abs(l) >= .42 ? 0 : l >= 0 ? l - .42 : l + .42; };

  useEffect(() => () => motor.cierra(), [motor]);
  useLayoutEffect(() => {
    if (!w || estudio.cargando) return;
    motor.pon(lienzo.current, { g: { w, h, izq, der: w - 8, suelo, techo, lugar: { x: Math.max(col / 2, R + 34), y: arriba + R, r: R }, x }, datos: eventos.map((q) => ({ id: q.id, dia: q.dia, r: radio(q), nivel: q.parte, tono: tonos(q.color, oscuro, q.pasado && q.falta <= 0 && q.id !== e?.id) })), sel: e?.id ?? null, orden, mes: clave, quieto, oscuro });
  }, [motor, w, h, eventos, e?.id, orden, clave, quieto, oscuro, estudio.cargando]);      // eslint-disable-line react-hooks/exhaustive-deps

  // arrastrar y lanzar: hasta 6 px es un clic; más, es la mano
  const raton = quieto ? {} : {
    onPointerDown: (ev) => { if (ev.button) return; mano.current = { id: ev.currentTarget.dataset.id, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, y: ev.clientY, vx: 0, vy: 0, t: ev.timeStamp }; ev.currentTarget.setPointerCapture(ev.pointerId); },
    onPointerMove: (ev) => {
      const m = mano.current; if (!m) return; if (!m.va && Math.hypot(ev.clientX - m.x0, ev.clientY - m.y0) < 6) return;
      const r = caja.current.getBoundingClientRect(), dt = Math.max(4, ev.timeStamp - m.t) / 1000; if (!m.va) { m.va = true; motor.toma(m.id, m.x0 - r.left, m.y0 - r.top); if (m.id === e?.id) setSel(null); }
      m.vx += ((ev.clientX - m.x) / dt - m.vx) * .4; m.vy += ((ev.clientY - m.y) / dt - m.vy) * .4; Object.assign(m, { x: ev.clientX, y: ev.clientY, t: ev.timeStamp }); motor.toma(m.id, ev.clientX - r.left, ev.clientY - r.top);
    },
    onPointerUp: (ev) => { const m = mano.current; if (m?.va) { const parada = ev.timeStamp - m.t > 90; motor.lanzar(m.id, parada ? 0 : m.vx, parada ? 0 : m.vy); m.fin = true; setTimeout(() => { if (mano.current === m) mano.current = null; }, 0); } else mano.current = null; },
    onPointerCancel: () => { const m = mano.current; if (m?.va) motor.lanzar(m.id, 0, 0); mano.current = null; },
  };
  const elige = (q) => { if (mano.current?.fin) return; if (q.id === e?.id) abrir(q.id); else setSel(q.id); };
  const teclas = (ev) => { if (ev.key === "Escape" && e && !ev.target.closest("form")) { setSel(null); return; } const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key], yo = d && ev.target.closest?.(".gr-ev"); if (!yo) return; const l = [...caja.current.querySelectorAll(".gr-ev")]; l[(l.indexOf(yo) + d + l.length) % l.length].focus(); };
  const equipo = e?.equipo.map((q) => q.nombre.split(" ")[0]).join(", ");
  return <main className="gr-agenda" ref={caja} onKeyDown={teclas} data-elegida={e ? "" : undefined} style={{ "--col": `${col}px`, "--izq": izq / (w || 1), "--sy": `${suelo}px`, "--ey": `${arriba + R}px`, "--ex": `${Math.max(col / 2, R + 34)}px`, "--er": `${R}px`, "--num": `${lim(paso * .52, 13, 20).toFixed(1)}px` }}>
    <canvas ref={lienzo} aria-hidden="true" />
    <div className="gr-suelo" aria-hidden="true">{[0, 1].map((k) => <i key={`${abre}${k}`} data-abre={abre > 0 || undefined} />)}</div>
    <div className="gr-regla">{w > 0 && Array.from({ length: n }, (_, i) => { const f = iso(mes.year, mes.month, i + 1), suyos = eventos.filter((q) => q.dia === i + 1), s = (new Date(mes.year, mes.month, i + 1).getDay() + 6) % 7;
      return <button key={i} type="button" style={{ transform: `translateX(${(x(i + 1) - paso / 2).toFixed(1)}px)`, width: `${paso.toFixed(2)}px` }} data-hoy={f === hoy || undefined} data-fin={s > 4 || undefined} data-lleno={suyos.length || undefined} onClick={() => (suyos.length ? setSel(suyos[(suyos.findIndex((q) => q.id === e?.id) + 1) % suyos.length].id) : nueva(f))} aria-label={`${dias[s]} ${i + 1}, ${suyos.length ? suyos.map((q) => q.cliente).join(", ") : t("nueva reserva", "new booking")}`}><span>{i + 1}</span></button>; })}</div>
    <div className="gr-bolas" role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)}>{eventos.map((q) => <button key={q.id} type="button" className="gr-ev" data-id={q.id} ref={(m) => { if (m) motor.nodos.set(q.id, m); else motor.nodos.delete(q.id); }} aria-pressed={q.id === e?.id} onClick={() => elige(q)} {...raton} data-testid={`ev-${q.id}`} data-pagado={q.falta <= 0 || undefined} style={{ "--alza": alza(q).toFixed(3) }}
      aria-label={`${q.cliente}, ${q.tipoNombre}, ${dias[q.semana]} ${q.dia} ${q.hora}, ${q.falta > 0 ? t(`faltan ${dinero(q.falta)}`, `${dinero(q.falta)} left`) : t("pagado", "paid")}`}>
      <span className="gr-dia">{q.id === e?.id || radio(q) > 104 ? `${dias[q.semana].slice(0, 3)} ` : ""}{q.dia}</span><span className="gr-nombre">{q.cliente}</span><span className="gr-falta">{q.falta > 0 ? redondo(q.falta) : t("Pagado", "Paid")}</span></button>)}</div>

    <div className="gr-mando"><h1 data-testid="if-mes">{nombreMes} <small>{mes.year}</small></h1><button type="button" className="gr-redondo" onClick={() => muda(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><button type="button" className="gr-redondo" onClick={() => muda(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button>{!esMesActual && <button type="button" className="gr-bot" onClick={() => muda(0)} data-testid="if-hoy">{t("Hoy", "Today")}</button>}
      <p><span><b>{redondo(resumen.cobrado)}</b> {t("cobrado", "collected")}</span>{resumen.falta > 0 && <span className="gr-falta"><b>{redondo(resumen.falta)}</b> {t("por cobrar", "to collect")}</span>}</p>
      {eventos.length > 0 && <button type="button" className="gr-bot" aria-pressed={orden} onClick={() => setOrden(!orden)}>{orden ? <MoveDown size={18} aria-hidden="true" /> : <CalendarRange size={18} aria-hidden="true" />}{orden ? t("Soltar", "Drop") : t("Por fecha", "By date")}</button>}</div>
    {e && <><button type="button" className="gr-redondo gr-soltar" onClick={() => setSel(null)} aria-label={t("Devolver al montón", "Put back")}><X size={20} /></button>
      <section className="gr-datos" key={e.id} aria-label={e.cliente}>
        <p className="gr-tira"><e.Icono size={20} aria-hidden="true" /><b>{e.tipoNombre}</b><span>{cuando(e, t)}</span>{e.hora && <span>{e.hora}</span>}</p>
        <p>{[e.lugar, e.invitados ? t(`${e.invitados} invitados`, `${e.invitados} guests`) : "", e.paquete].filter(Boolean).join(", ") || t("Sin lugar todavía", "No venue yet")}{equipo && <><br />{t("Van", "Crew:")} {equipo}</>}</p>
        <div className="gr-pago"><p><b>{dinero(e.pagado)}</b> {t("de", "of")} {dinero(e.total)}</p><button type="button" className="gr-bot" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir", "Open")}</button></div>
        <Cobro key={e.id} estudio={estudio} e={e} />
      </section></>}
    {!eventos.length && !estudio.cargando && <button type="button" className="gr-hueca" onClick={() => nueva()}><Plus size={34} aria-hidden="true" />{t("Agrega la primera reserva", "Add the first booking")}</button>}
  </main>;
}
