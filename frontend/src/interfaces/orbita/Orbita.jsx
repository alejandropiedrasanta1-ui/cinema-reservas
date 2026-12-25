// Órbita: una carta celeste grabada. Hoy es el sol, cada reserva un planeta (distancia = días, tamaño = precio, luz = cobrado).
import "./orbita.css";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2, X } from "lucide-react";
import Numero from "@/components/motion/Numero";
import { Marca } from "../Marco";
import { iso, diasDelMes, useRecordado } from "../useEstudio";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import { aros, astro, colores, crearCielo, sistema } from "./cielo";

const DIA = 86400000, faltan = (hoy, f) => Math.round((new Date(`${f}T00:00:00`) - new Date(`${hoy}T00:00:00`)) / DIA);
const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : e.dias === -1 ? t("Ayer", "Yesterday") : t(`Hace ${-e.dias} días`, `${-e.dias} days ago`));
const fechaDe = (e, { dias, meses, t }, larga) => (!e.fecha ? t("Sin fecha", "No date") : larga ? `${dias[e.semana]} ${e.dia} ${t("de ", "")}${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}` : `${dias[e.semana].slice(0, 3)} ${e.dia} ${meses[+e.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase()}`);
const cl = (...c) => c.filter(Boolean).join(" ");
const useEscena = (motor, escena, dir) => useLayoutEffect(() => { motor.escena(escena, dir?.current); }, [motor, escena]); // eslint-disable-line react-hooks/exhaustive-deps
const medidor = document.createElement("canvas").getContext("2d");

export default function Orbita({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto, oscuro } = estudio, menu = useMenu(estudio), [motor] = useState(crearCielo), caja = useRef(null), a = useRef(null), b = useRef(null), nav = useRef(null), [m, setM] = useState(null), [aqui, setAqui] = useState(0);
  useLayoutEffect(() => motor.montar(a.current, b.current), [motor]);
  useLayoutEffect(() => { motor.vestir(oscuro, quieto); }, [motor, oscuro, quieto]);
  useLayoutEffect(() => { const mide = () => { const r = caja.current.getBoundingClientRect(); motor.tamano(r.width, r.height); setM({ W: r.width, H: r.height }); }, o = new ResizeObserver(mide); mide(); o.observe(caja.current); return () => o.disconnect(); }, [motor]);
  // el sol del menú se desliza hasta la pantalla abierta
  useLayoutEffect(() => { const e = nav.current.querySelector("[aria-current]"); if (e) setAqui(e.offsetLeft + e.offsetWidth / 2); }, [vista, m, t]);
  const p = { estudio, motor, ...m, ir, abrir, nueva }, hoja = pagina && <div className="or-hoja"><div>{pagina}</div></div>;
  return (
    <div className="or" data-testid="if-orbita" data-vista={vista}>
      <header className="or-ecl"><Marca className="or-marca" />
        <nav ref={nav} aria-label={t("Pantallas", "Screens")}>{menu.map((x) => <IrA key={x.id} m={x} vista={vista} ir={ir} className={cl("or-ir", !x.principal && "or-menor")} />)}<i className="or-paso" aria-hidden="true" style={{ transform: `translateX(${aqui}px)` }} /></nav>
        <Nueva nueva={nueva} estudio={estudio} className="or-bot or-lleno"><Plus size={17} aria-hidden="true" />{t("Nueva reserva", "New booking")}</Nueva></header>
      <main className="or-cielo" ref={caja}><canvas ref={a} aria-hidden="true" /><canvas ref={b} aria-hidden="true" />
        {m && <div className={`or-vista or-v-${vista}`} key={vista === "ficha" ? `f${id}` : vista}>
          {vista === "agenda" && <Sistema {...p} />}{vista === "lista" && <Catalogo {...p} />}{vista === "ficha" && <Planeta key={id} id={id} {...p} />}{vista === "equipo" && <Cometas {...p} />}{vista === "metas" && <Reloj {...p} />}
          {vista === "ajustes" && <Constelacion {...p} s={secciones}>{hoja}</Constelacion>}
          {pagina && vista !== "ajustes" && <Lamina {...p} vista={vista} titulo={menu.find((x) => x.id === vista)?.nombre}>{hoja}</Lamina>}
        </div>}
      </main>
    </div>
  );
}

/** Un astro suelto (filas, lunas): su propio lienzo, con la misma mano que el cielo. La luz crece cuando cambia. */
function Astro({ r, parte, tipo, rumbo, oscuro, quieto, className }) {
  const ref = useRef(null), visto = useRef(null), l = Math.ceil(r * 3.7);
  useLayoutEffect(() => {
    const c = ref.current.getContext("2d"), D = Math.min(2, window.devicePixelRatio || 1), col = colores(oscuro), de = visto.current ?? parte, t0 = performance.now(); let id = 0; ref.current.width = ref.current.height = l * D;
    const pinta = (t) => { const k = de === parte || quieto ? 1 : Math.min(1, (t - t0) / 800), q = 1 - (1 - k) ** 3; c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, l, l); visto.current = de + (parte - de) * q; astro(c, l / 2, l / 2, r, { parte: visto.current, tipo, rumbo, col, aro: parte >= 1 ? q : 0 }); if (k < 1) id = requestAnimationFrame(pinta); };
    pinta(t0); return () => cancelAnimationFrame(id);
  }, [r, parte, tipo, rumbo, oscuro, quieto, l]);
  return <canvas ref={ref} className={className} style={{ width: l, height: l, margin: -(l / 2 - r) }} aria-hidden="true" />;
}

function Sistema({ estudio, motor, W, H, abrir, nueva }) {
  const { t, eventos, todos, nombreMes, mes, meses, hoy, dias, cambiarMes, irHoy, esMesActual, proximo, resumen, redondo, dinero } = estudio, [sel, setSel] = useRecordado("orbita-sel", null), dir = useRef(1), clave = `${mes.year}-${mes.month}`;
  const lista = useMemo(() => (esMesActual ? [...eventos, ...todos.filter((e) => e.dias >= 0 && e.dias <= 35 && !eventos.includes(e))] : eventos).slice(0, 70), [eventos, todos, esMesActual]), e = lista.find((x) => x.id === sel) || null, i = lista.indexOf(e);
  const base = useMemo(() => {
    const n = diasDelMes(mes.year, mes.month), ancho = (x) => { medidor.font = `500 ${x.id === proximo?.id ? 20 : 16}px "Jost Variable"`; return Math.min(210, Math.max(medidor.measureText(x.cliente).width, 60)) + 10; };
    const s = sistema({ eventos: lista, W, H, di: faltan(hoy, iso(mes.year, mes.month, 1)), df: faltan(hoy, iso(mes.year, mes.month, n)), ancho, letreros: [{ x: 0, y: 0, w: 470, h: 150 }, { x: 0, y: H - 104, w: 430, h: 104 }] }), D0 = new Date(`${hoy}T00:00:00`);
    s.anillos.forEach((r) => { r.texto = r.semana === 1 ? t("1 semana", "1 week") : t(`${r.semana} semanas`, `${r.semana} weeks`); });
    s.marcas.forEach((k) => { const d = new Date(D0.getFullYear(), D0.getMonth(), D0.getDate() + k.dias); k.lunes = d.getDay() === 1; k.texto = k.texto && String(d.getDate()); }); return s;
  }, [lista, W, H, mes, hoy, t, proximo?.id]);
  const p = e && base.planetas.find((x) => x.id === e.id);
  const escena = useMemo(() => {
    const z = p ? Math.min(9, Math.max(2.2, Math.min(H * 0.24, W * 0.14) / p.r)) : 1, sol = p ? [W * 0.335 - p.a * Math.cos(p.th) * z, H * 0.55 - p.b * Math.sin(p.th) * z] : base.sol;
    return { vista: "agenda", clave, ancho: `${W}x${H}`, ...base, sol, z, rs: base.rs * (p ? 1 + (z - 1) * 0.4 : 1), eje: !p, deriva: !p, elegido: p?.id, camino: p, ficha: p && [W * 0.56, H * 0.55], letrero: [String(+hoy.slice(8)), meses[+hoy.slice(5, 7) - 1].slice(0, 3).toLowerCase()] };
  }, [base, p, clave, W, H, hoy, meses]);
  useEscena(motor, escena, dir); useEffect(() => () => motor.pausar(false), [motor]);
  const pasa = (d) => { dir.current = d; setSel(null); cambiarMes(d); }, otro = (d) => setSel(lista[(i + d + lista.length) % lista.length].id);
  useEffect(() => { const k = (x) => x.key === "Escape" && !document.querySelector('[role="dialog"], [role="alertdialog"]') && setSel(null); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [setSel]);
  return <div className="or-sistema" data-cerca={!!e || undefined} onPointerOver={(x) => motor.pausar(!!x.target.closest(".or-astro"))} onPointerLeave={() => motor.pausar(false)}>
    <div className="or-lejos" onClick={() => setSel(null)} aria-hidden="true" />
    <div role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)} key={clave}>{lista.map((x) => { const q = base.planetas.find((y) => y.id === x.id); return <button key={x.id} type="button" className="or-astro" ref={(n) => { if (n) motor.botones.set(x.id, n); else motor.botones.delete(x.id); }} data-lado={q.lado || "oculto"} style={{ "--s": `${q.s}px` }} data-prox={x.id === proximo?.id || undefined} data-pasado={x.pasado || undefined} aria-pressed={x.id === e?.id} onClick={() => (x.id === e?.id ? abrir(x.id) : setSel(x.id))} data-testid={`ev-${x.id}`}
      aria-label={`${x.cliente}, ${x.tipoNombre}, ${fechaDe(x, estudio, true)} ${x.hora}, ${cuando(x, t)}, ${x.falta > 0 ? t(`debe ${dinero(x.falta)}`, `owes ${dinero(x.falta)}`) : t("pagado", "paid")}`}><span className="or-nom"><b>{x.cliente}</b><small>{x.id === proximo?.id ? cuando(x, t) : `${dias[x.semana].slice(0, 3)} ${x.dia}`}</small></span></button>; })}</div>
    <div className="or-mes"><h2 data-testid="if-mes">{nombreMes} <span>{mes.year}</span></h2><button type="button" className="or-red" onClick={() => pasa(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><button type="button" className="or-red" onClick={() => pasa(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button>{!esMesActual && <button type="button" className="or-bot" onClick={() => { dir.current = hoy > `${mes.year}-${String(mes.month + 1).padStart(2, "0")}` ? 1 : -1; setSel(null); irHoy(); }} data-testid="if-hoy">{t("Hoy", "Today")}</button>}{e && <button type="button" className="or-bot" onClick={() => setSel(null)}>{t("Ver todo", "See all")}</button>}</div>
    <p className="or-suma"><span><b className="or-luz"><Numero value={resumen.cobrado} format={redondo} /></b>{t("cobrado", "collected")}</span><span><b><Numero value={resumen.falta} format={redondo} /></b>{t("por cobrar", "to collect")}</span></p>
    {!lista.length && <button type="button" className="or-nadie" onClick={() => nueva()}>{t("Cielo despejado", "Clear sky")}<span>{t("Agregar un evento", "Add an event")}</span></button>}
    {e && <article className="or-tecnica" key={e.id}>
      <header><div><h3>{e.cliente}</h3><p>{e.tipoNombre}, {cuando(e, t).toLowerCase()}</p></div><button type="button" className="or-red" onClick={() => setSel(null)} aria-label={t("Cerrar", "Close")}><X size={18} /></button></header>
      <div className="or-debe"><small>{e.falta > 0 ? t("Falta", "Left") : t("Pagado", "Paid")}</small><strong data-luz={e.falta <= 0 || undefined}><Numero value={e.falta > 0 ? e.falta : e.total} format={dinero} /></strong></div>
      <Cobro estudio={estudio} e={e} />
      <dl><div><dt>{t("Fecha", "Date")}</dt><dd>{[fechaDe(e, estudio, true), e.hora].filter(Boolean).join(", ")}</dd></div><div><dt>{t("Lugar", "Venue")}</dt><dd>{e.lugar || t("Por definir", "To be set")}</dd></div>{(e.invitados > 0 || e.paquete) && <div><dt>{t("Paquete", "Package")}</dt><dd>{[e.paquete, e.invitados > 0 && t(`${e.invitados} invitados`, `${e.invitados} guests`)].filter(Boolean).join(", ")}</dd></div>}{e.equipo.length > 0 && <div><dt>{t("Equipo", "Team")}</dt><dd>{e.equipo.map((q) => q.nombre.split(" ")[0]).join(", ")}</dd></div>}<div><dt>{t("Cobrado", "Collected")}</dt><dd>{dinero(e.pagado)} {t("de", "of")} {dinero(e.total)}</dd></div></dl>
      <footer><button type="button" className="or-bot or-lleno" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir reserva", "Open booking")}</button>{lista.length > 1 && <><button type="button" className="or-red" onClick={() => otro(-1)} aria-label={t("Evento anterior", "Previous event")}><ChevronLeft /></button><button type="button" className="or-red" onClick={() => otro(1)} aria-label={t("Evento siguiente", "Next event")}><ChevronRight /></button></>}</footer>
    </article>}
  </div>;
}

function Catalogo({ estudio, motor, W, H, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(40), { t, dinero, oscuro, quieto } = estudio, caja = useRef(null), visibles = l.resultados.slice(0, n), alto = H - 84, R = alto * 0.62, cx = -alto * 0.3, margen = cx + R + 46, mayor = Math.max(1, ...visibles.map((e) => e.total)), fila = Math.min(128, Math.max(62, (alto - 16) / Math.max(1, visibles.length)));
  useEscena(motor, useMemo(() => ({ vista: "lista", clave: "lista", ancho: `${W}x${H}`, sol: [cx, 84 + alto / 2], rs: alto * 0.24, g: 1.1, anillos: aros(R / 4).map((a, i) => ({ ...a, fuerte: i === 3 })) }), [W, H, cx, alto, R]));
  // los astros ruedan por la curva de la órbita al desplazar la lista
  const acomoda = useCallback(() => { const c = caja.current; if (!c) return; for (const f of c.querySelectorAll(".or-fila")) { const y = f.offsetTop - c.scrollTop + f.offsetHeight / 2 - alto / 2; f.style.setProperty("--x", `${(cx + Math.sqrt(Math.max(0, R * R - y * y))).toFixed(1)}px`); } }, [alto, cx, R]);
  useLayoutEffect(acomoda);
  return <><div className="or-mando"><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></div>
    <div className="or-catalogo" ref={caja} onScroll={acomoda} style={{ "--m": `${margen}px`, "--h": `${fila}px` }}>
      {visibles.map((e, i) => { const r = 11 + 17 * Math.sqrt(e.total / mayor); return <button key={e.id} type="button" className="or-fila" style={{ "--i": Math.min(i, 14) }} data-cancelada={e.estado === "Cancelado" || undefined} data-testid={`fila-${e.id}`} onClick={(x) => { const q = x.currentTarget.querySelector("canvas").getBoundingClientRect(), s = caja.current.parentElement.getBoundingClientRect(); motor.desde(q.left + q.width / 2 - s.left, q.top + q.height / 2 - s.top, r); abrir(e.id); }}>
        <span className="or-via"><i /><span><Astro r={r} parte={e.parte} tipo={e.tipo} rumbo={Math.PI} oscuro={oscuro} quieto={quieto} /></span></span>
        <b>{e.cliente}<small>{e.tipoNombre}</small></b><span>{fechaDe(e, estudio)}<small>{e.fecha.slice(0, 4)}{e.hora && `, ${e.hora}`}</small></span><span className="or-lugar">{e.lugar || t("Sin lugar", "No venue")}</span><span className="or-cuando">{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : cuando(e, t)}</span><strong data-luz={e.falta <= 0 || undefined}>{e.falta > 0 ? dinero(e.falta) : t("Pagado", "Paid")}<small>{t("de", "of")} {dinero(e.total)}</small></strong></button>; })}
      {!visibles.length && <p className="or-nadie">{t("Nada por aquí", "Nothing here")}</p>}{l.resultados.length > n && <button type="button" className="or-bot or-mas" onClick={() => setN((x) => x + 40)}>{t(`Ver más (${l.resultados.length - n})`, `See more (${l.resultados.length - n})`)}</button>}
    </div></>;
}

function Planeta({ id, estudio, motor, W, H, ir }) {
  const f = useFicha(id, estudio), { t, dinero, oscuro, quieto } = estudio, e = f.e, r = Math.min(H * 0.39, W * 0.2), x = W * 0.115, R = r * 1.235, n = e?.equipo.length || 0;
  useEscena(motor, useMemo(() => ({ vista: "ficha", clave: id, ancho: `${W}x${H}`, sol: [W * 1.12, -H * 0.36], rs: H * 0.3, g: -0.5, z: 1.25, anillos: aros(H * 0.24, 14, H * 0.4), gigante: e && { id, x, y: H / 2, r, parte: e.parte, tipo: e.tipo } }), [id, W, H, r, x, !e, e?.parte, e?.tipo])); // eslint-disable-line react-hooks/exhaustive-deps
  if (!e) return <SinFicha f={f} estudio={estudio} ir={ir} className="or-sin" />;
  // el equipo son sus lunas: cada una en el punto de la órbita que le toca por altura
  const paso = Math.min(74, (H - 150) / Math.max(1, n)), luna = (i) => x + Math.sqrt(Math.max(0, R * R - ((i - (n - 1) / 2) * paso) ** 2));
  return <>
    <div className="or-lunas" style={{ "--paso": `${paso}px`, "--fx": `${x + Math.sqrt(Math.max(0, R * R - (H / 2 - 50) ** 2)) + 26}px`, width: W * 0.575 }}><EquipoFicha f={f} estudio={estudio} persona={(p, bot) => { const i = e.equipo.findIndex((q) => q.id === p.id); return <div className="or-luna" style={{ transform: `translateX(${luna(i) - 13}px)`, "--i": i }}><Astro r={13} parte={p.pagado ? 1 : 0} tipo="" rumbo={Math.PI} oscuro={oscuro} quieto={quieto} /><span><b>{p.nombre}</b><small>{p.rol}, {dinero(p.pago)}</small></span>{bot}</div>; }} /></div>
    <div className="or-atlas"><div className="or-ficha" data-testid="ficha">
      <header><button type="button" className="or-red" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><p>{e.tipoNombre}, {fechaDe(e, estudio, true)}<b>{cuando(e, t)}</b></p><Guardar f={f} estudio={estudio} className="or-bot or-guardar" /></header>
      <h1>{e.cliente}</h1>
      <section className="or-cuenta"><div className="or-debe"><small>{e.falta > 0 ? t("Falta", "Left") : t("Pagado", "Paid")}</small><strong data-luz={e.falta <= 0 || undefined}><Numero value={e.falta > 0 ? e.falta : e.total} format={dinero} /></strong></div><dl><div><dt>{t("Cobrado", "Collected")}</dt><dd>{dinero(e.pagado)}</dd></div><div><dt>{t("Precio", "Price")}</dt><dd>{dinero(e.total)}</dd></div><div><dt>{t("Te queda", "You keep")}</dt><dd>{dinero(f.queda)}</dd></div></dl><Cobro estudio={estudio} e={e} /></section>
      <div className="or-actos"><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /></div>
      <section className="or-tabla or-datos" aria-label={t("Datos", "Details")}>{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</section>
      <section className="or-tabla"><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></section>
      <section><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></section>
    </div></div>
  </>;
}

const COLA = Array.from({ length: 19 }, (_, i) => { const k = (i - 9) / 9, l = 400 - k * k * 130 - ((i * 37) % 11) * 9; return `M0 ${50 + k * 27}C${l * 0.35} ${50 + k * 27} ${l * 0.7} ${50 + k * 34 - 3} ${l} ${46 + k * 50}`; }).join("");
function Cometas({ estudio, motor, W, H, abrir }) {
  const { t, equipo, debeEquipo, dinero, redondo, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null), mayor = Math.max(1, ...equipo.map((p) => p.debe));
  useEscena(motor, useMemo(() => ({ vista: "equipo", clave: "equipo", ancho: `${W}x${H}`, sol: [-H * 0.17, H * 1.17], rs: H * 0.12, g: -0.9, anillos: aros(H * 0.15, 14, H * 0.4) }), [W, H]));
  return <><div className="or-mando or-cabeza"><h2>{debeEquipo > 0 ? <>{t("Debes", "You owe")} <b><Numero value={debeEquipo} format={redondo} /></b></> : t("Equipo al día", "All paid")}</h2>{debeEquipo > 0 && <button type="button" className="or-bot or-lleno" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="or-bot" onClick={s.nuevo} data-testid="socio-nuevo"><Plus size={17} aria-hidden="true" />{t("Agregar a alguien", "Add someone")}</button></div>
    <div className="or-cometas" data-pocos={equipo.length <= 4 || undefined}>{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((x, y) => x.pasado - y.pasado || x.fecha.localeCompare(y.fecha)), parte = p.debe + p.pagado > 0 ? p.pagado / (p.debe + p.pagado) : 1; return <article key={p.id} className="or-cometa" data-libre={p.debe <= 0 || undefined} data-testid={`socio-${p.id}`} style={{ "--i": i, "--cola": p.debe > 0 ? 0.42 + 0.58 * p.debe / mayor : 0 }}>
      <div className="or-cuerpo" aria-hidden="true"><svg className="or-cola" viewBox="0 0 400 100" preserveAspectRatio="none"><path d={COLA} pathLength="1" /></svg><span className="or-nucleo">{p.foto ? <img src={p.foto} alt="" /> : p.nombre.slice(0, 1)}<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" /><circle cx="50" cy="50" r="48" pathLength="1" className="or-luz" style={{ "--v": parte }} /></svg></span></div>
      <h3>{p.nombre}<small>{p.rol}</small></h3>
      <div className="or-debe"><small>{p.debe > 0 ? t("Le debes", "You owe") : t("Al día", "Paid up")}</small><strong data-luz={p.debe <= 0 || undefined}><Numero value={p.debe > 0 ? p.debe : p.pagado} format={dinero} /></strong></div>
      <footer>{p.debe > 0 && <button type="button" className="or-bot or-cobre" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}<Asignar estudio={estudio} socio={p} />{suyos.length > 0 && <button type="button" className="or-bot" onClick={() => setVer(ver === p.id ? null : p.id)} aria-expanded={ver === p.id} data-testid={`socio-eventos-${p.id}`}>{t(`${p.eventos} eventos`, `${p.eventos} events`)}</button>}<button type="button" className="or-red" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={16} /></button><button type="button" className="or-red" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={16} /></button></footer>
      {ver === p.id && <ul>{suyos.slice(0, 30).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{e.fecha.split("-").reverse().join("/")} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>}
    </article>; })}</div>{!equipo.length && <button type="button" className="or-nadie" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button>}{s.formulario}</>;
}

const polar = (r, a) => `${(r * Math.sin(a)).toFixed(1)} ${(-r * Math.cos(a)).toFixed(1)}`, gajo = (r1, r2, a, b) => `M${polar(r1, a)}L${polar(r2, a)}A${r2} ${r2} 0 0 1 ${polar(r2, b)}L${polar(r1, b)}A${r1} ${r1} 0 0 0 ${polar(r1, a)}Z`;
function Reloj({ estudio, motor, W, H }) {
  const m = useMetas(estudio), { t, redondo, hoy } = estudio, TAU = Math.PI * 2, L = H / 2 - 44, R = Math.min(L - 50, W * 0.21), rx = R + 80, ry = Math.min(L, R + 62), r1 = R * 0.42, r2 = R * 0.86, por = `${Math.round(m.parte * 100)} %`, mayor = Math.max(1, ...m.meses.map((x) => x.va));
  useEscena(motor, useMemo(() => ({ vista: "metas", clave: "metas", ancho: `${W}x${H}`, sol: [W / 2, H / 2], rs: r1 * 0.58, g: 0.4, anillos: aros(R * 0.45, 14, R * 1.62), letrero: m.gastos ? undefined : [por] }), [W, H, R, r1, por, m.gastos]));
  const bisiesto = new Date(m.year, 1, 29).getMonth() === 1 ? 366 : 365, dia = faltan(`${m.year}-01-01`, hoy) / bisiesto;
  return <div className="or-reloj" key={`${m.year}${m.tipo}`}>
    <svg style={{ width: R * 2.1, height: R * 2.1 }} viewBox={`${-R * 1.05} ${-R * 1.05} ${R * 2.1} ${R * 2.1}`} aria-hidden="true"><defs><pattern id="or-buril" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-38)"><path d="M0 2.5H5" /></pattern></defs>
      <path className="or-dias" d={Array.from({ length: 365 }, (_, i) => { const a = i / 365 * TAU; return `M${polar(R * 0.9, a)}L${polar(R * (i % 5 ? 0.915 : 0.935), a)}`; }).join("")} />
      {m.meses.map((x, i) => { const a = i / 12 * TAU + 0.018, b = (i + 1) / 12 * TAU - 0.018, v = m.gastos ? x.va / mayor : Math.min(1, x.parte); return <g key={x.mes} className="or-gajo" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--i": i }}><path d={gajo(r1, r2, a, b)} />{v > 0.01 && <path className="or-hecho" d={gajo(r1, r1 + (r2 - r1) * v, a, b)} />}</g>; })}
      {dia > 0 && dia < 1 && <path className="or-gnomon" d={`M${polar(r1 * 0.9, dia * TAU - 0.09)}L${polar(R * 0.97, dia * TAU)}L${polar(r1 * 0.9, dia * TAU + 0.09)}Z`} />}
      <circle r={R * 0.985} className="or-anio" /><circle r={R * 0.985} className="or-anio or-va" pathLength="1" transform="rotate(-90)" style={{ "--v": m.gastos ? 0 : Math.min(1, m.parte) }} /></svg>
    {m.meses.map((x, i) => { const a = (i + 0.5) / 12 * TAU; return <div key={x.mes} className="or-hora b-angosta" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ left: W / 2 + rx * Math.sin(a), top: H / 2 - ry * Math.cos(a), "--i": i }}><b>{x.nombre.slice(0, 3)}</b><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} vacio={t("Meta", "Goal")} al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</div>; })}
    <div className="or-esq or-ne"><h2 data-testid="meta-year">{m.year}</h2><button type="button" className="or-red" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><button type="button" className="or-red" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button></div>
    <div className="or-esq or-so" role="group" aria-label={t("Qué se mide", "What to track")}>{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}><i aria-hidden="true" />{x.nombre}</button>)}</div>
    <div className="or-esq or-no"><strong><Numero value={m.va} format={redondo} /></strong><small>{m.gastos ? t("gastado", "spent") : t("este año", "this year")}</small></div>
    {!m.gastos && <div className="or-esq or-se"><p><small>{t("Meta", "Goal")}</small><Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></p>{m.anual > 0 && <p><small>{m.falta > 0 ? t("Faltan", "Left") : t("Cumplida", "Reached")}</small><b>{m.falta > 0 ? redondo(m.falta) : por}</b></p>}</div>}
  </div>;
}

const ZIG = [0.16, 0.5, 0.3, 0.02, 0.34, 0.62, 0.4, 0.1, 0.26, 0.56, 0.2, 0.44];
function Constelacion({ estudio, motor, W, H, s, children }) {
  const n = s.lista.length, i = Math.max(0, s.lista.findIndex((x) => x.id === s.activa)), antes = useRef(i), de = antes.current, h = Math.min(74, (H - 40) / Math.max(1, n)), an = Math.min(330, W * 0.27), x = (k) => 22 + ZIG[k % 12] * (an - 210), y = (k) => (k + 0.5) * h, tramo = (a, b) => { const p = []; for (let k = a; a < b ? k <= b : k >= b; k += a < b ? 1 : -1) p.push(`${x(k)} ${y(k)}`); return `M${p.join("L")}`; };
  useEffect(() => { antes.current = i; }, [i]);
  useEscena(motor, useMemo(() => ({ vista: "ajustes", clave: "ajustes", ancho: `${W}x${H}`, sol: [an * 0.4, H * 1.4], rs: H * 0.3, g: 1.9, anillos: aros(H * 0.2, 14, H * 0.5) }), [W, H, an]));
  return <div className="or-conste" style={{ gridTemplateColumns: `${an}px minmax(0, 1fr)` }}><div className="or-estrellas" role="tablist" aria-orientation="vertical" style={{ height: n * h }}>
    <svg aria-hidden="true">{n > 1 && <path d={tramo(0, n - 1)} className="or-hilo" />}{n > 1 && de !== i && <path key={`${de}-${i}`} d={tramo(de, i)} pathLength="1" className="or-hilo or-nuevo" />}</svg>
    {s.lista.map((q, k) => <button key={q.id} type="button" role="tab" aria-selected={s.activa === q.id} onClick={() => s.elegir(q.id)} data-testid={`pestana-${q.id}`} style={{ left: x(k) - 22, top: y(k) - Math.min(23, h / 2), height: Math.min(46, h), maxWidth: an - x(k) + 22 }}><svg viewBox="-22 -22 44 44" aria-hidden="true"><path d="M0-15 3-3 15 0 3 3 0 15-3 3-15 0-3-3Z" /></svg><span>{q.titulo}</span></button>)}
  </div>{children}</div>;
}

function Lamina({ estudio, motor, W, H, vista, titulo, children }) {
  useEscena(motor, useMemo(() => { const s = { datos: [[W * 0.09, H * 0.74], H * 0.13, -1.4], apariencia: [[W * 0.92, H * 0.3], H * 0.11, 2.4], actualizaciones: [[0, H * 0.5], H * 0.15, 0.7] }[vista] || [[0, 0], 90, 0]; return { vista, clave: vista, ancho: `${W}x${H}`, sol: s[0], rs: s[1], g: s[2], anillos: aros(H * 0.13, 14, s[1] * 2.1) }; }, [vista, W, H]));
  return <div className={`or-lamina or-l-${vista}`}>{vista !== "actualizaciones" && <h1>{titulo}</h1>}{children}</div>;
}
