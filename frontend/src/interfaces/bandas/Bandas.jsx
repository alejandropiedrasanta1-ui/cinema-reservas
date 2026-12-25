// Interfaz «Bandas»: cada evento del mes es una franja de color que se llena desde abajo con lo cobrado.
// Las mismas franjas pasan a ser filas (equipo: lo ya pagado) y barras (metas: lo vendido), así que al
// cambiar de vista se mueven en vez de desaparecer. Las medidas están en trazo.js.
import "./bandas.css";
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Marca, MenuMas } from "../Marco";
import { iso, leerMonto, useRecordado } from "../useEstudio";
import { ajustaNombre, anchoMonto, barras, columnas, cuerpoDia, etiqueta, filas, rayaMeta, tramosMeta } from "./trazo";

const COLORES = 7;
const visita = { hecha: false };          // la entrada (crecen desde abajo) solo se ve al abrir la app, no al volver de una ficha
const sinMovimiento = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const une = (nombres, y) => (nombres.length < 2 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} ${y} ${nombres[nombres.length - 1]}`);

/** Cantidad que cuenta hasta su valor nuevo cuando cambia (al aparecer se ve ya puesta). */
function Cifra({ v, f, viva }) {
  const [n, setN] = useState(v), va = useRef(v);
  useEffect(() => {
    const de = va.current;
    if (de === v) return;
    if (!viva || sinMovimiento()) { va.current = v; return; }
    const t0 = performance.now(); let id;
    const paso = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 750));
      va.current = p < 1 ? Math.round(de + (v - de) * (1 - (1 - p) ** 4)) : v;
      setN(va.current); if (p < 1) id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [v, viva]);
  return f(viva && !sinMovimiento() ? n : v);
}

/** «Boda el sábado 26 a las 15:30», «Boda, fue ayer» */
function cuando(e, t, dias) {
  const cerca = { "0": t("hoy", "today"), "1": t("mañana", "tomorrow"), "-1": t("ayer", "yesterday") }[e.dias];
  const dia = cerca || t(`el ${dias[e.semana]} ${e.dia}`, `on ${dias[e.semana]} ${e.dia}`);
  return `${e.tipoNombre}${e.pasado ? t(", fue ", ", it was ") : " "}${dia}${e.hora ? t(` a las ${e.hora}`, ` at ${e.hora}`) : ""}`;
}
const resumenPago = (e, t, dinero) => (e.total <= 0 ? t("sin precio todavía", "no price yet") : e.falta > 0 ? t(`faltan ${dinero(e.falta)}`, `${dinero(e.falta)} left`) : t("todo pagado", "fully paid"));

/** Lo que se lee al abrir una banda. `fuera` = se está cerrando: solo se desvanece. */
function Ficha({ e, w, fuera, sola, est, abrir, cerrar }) {
  const { t, dinero, dias, simbolo, cobrar, viva } = est;
  const [texto, setTexto] = useState(""), [pagando, setPagando] = useState(false);
  const ocupado = useRef(false), verFicha = useRef(null), campo = useRef(null);
  const [ancho, setAncho] = useState(w);          // al cerrarse conserva su ancho: el texto no se reacomoda mientras se va
  if (!fuera && ancho !== w) setAncho(w);
  const negativo = /^\D*[-−]/.test(texto), monto = negativo ? NaN : leerMonto(texto), vale = monto > 0;
  const deMas = e.total > 0 ? Math.max(0, e.pagado - e.total) : 0, cobrable = e.total > 0 && e.falta > 0;
  const pasa = vale && monto > e.falta + 0.005;
  const cobra = async (ev) => {
    ev.preventDefault();
    if (ocupado.current) return;
    ocupado.current = true; setPagando(true);
    const listo = await cobrar(e.id, negativo ? 0 : texto);
    ocupado.current = false; setPagando(false);
    if (listo) { setTexto(""); if (vale && monto >= e.falta - 0.005) verFicha.current?.focus({ preventScroll: true }); } else campo.current?.select();
  };
  const lugar = [e.lugar || t("Sin lugar todavía", "No venue yet"), e.invitados > 0 && t(`${e.invitados} ${e.invitados === 1 ? "invitado" : "invitados"}`, `${e.invitados} ${e.invitados === 1 ? "guest" : "guests"}`)].filter(Boolean).join(", ");
  const equipo = e.equipo.length ? t("Con ", "With ") + une(e.equipo.map((p) => p.nombre), t("y", "and")) : t("Sin equipo asignado", "No team assigned");
  const largo = e.cliente.length > 44 ? "3" : e.cliente.length > 24 ? "2" : "1";
  return (
    <>
      {cobrable && <div className="bandas-previa" style={{ transform: `scaleY(${vale && !fuera ? Math.min(1, (e.pagado + Math.min(monto, e.falta)) / e.total) : 0})` }} />}
      <section className="bandas-ficha" data-fuera={fuera || undefined} style={{ "--w": `${ancho}px` }} inert={fuera} aria-label={e.cliente}>
        <h2 data-largo={largo} title={e.cliente}>{e.cliente}</h2>
        <p title={cuando(e, t, dias)}>{cuando(e, t, dias)}</p>
        <p title={lugar}>{lugar}</p>
        <p title={equipo}>{equipo}</p>
        <div className="bandas-dinero">
          {(e.total > 0 || e.pagado > 0) && <div><strong><Cifra v={e.pagado} f={dinero} viva={viva} /></strong>{t("cobrado", "collected")}</div>}
          {e.total <= 0 ? <div><strong>{t("Sin precio", "No price")}</strong>{t("ponle el total en la ficha", "set the total in the details")}</div>
            : deMas > 0 ? <div><strong>{dinero(deMas)}</strong>{t("de más", "over the total")}</div>
              : cobrable ? <div aria-live="polite"><strong><Cifra v={e.falta} f={dinero} viva={viva} /></strong>{pasa ? t("es menos de lo que escribiste", "is less than what you typed") : vale ? t(`quedarían ${dinero(e.falta - monto)}`, `would leave ${dinero(e.falta - monto)}`) : t("por cobrar", "to collect")}</div>
                : <div><strong>{t("Pagado", "Paid")}</strong>{t("no falta nada", "nothing left")}</div>}
        </div>
        <div className="bandas-acciones">
          {cobrable && (
            <form className="bandas-campo" onSubmit={cobra}>
              <label><span>{simbolo}</span><input ref={campo} className="bandas-monto" inputMode="decimal" autoComplete="off" maxLength={18} value={texto} onChange={(ev) => setTexto(ev.target.value)} placeholder={t("Monto", "Amount")} aria-label={t(`Cuánto te pagó ${e.cliente}`, `How much ${e.cliente} paid you`)} data-testid={fuera ? undefined : "cobro-monto"} /></label>
              {!texto && <button type="button" className="bandas-todo" title={dinero(e.falta)} aria-label={t(`Todo lo que falta, ${dinero(e.falta)}`, `Everything left, ${dinero(e.falta)}`)} onClick={() => { setTexto(String(e.falta)); campo.current?.focus({ preventScroll: true }); }}>{t("Todo", "All")}</button>}
              <button type="submit" className="bandas-cobrar" disabled={pagando} data-testid={fuera ? undefined : "cobro-ok"}>{t("Registrar pago", "Record payment")}</button>
            </form>
          )}
          <button type="button" ref={verFicha} className="bandas-pildora" onClick={() => abrir(e.id)} data-testid={fuera ? undefined : "ver-ficha"}>{t("Ver ficha", "View details")}</button>
        </div>
      </section>
      {!sola && !fuera && <button type="button" className="bandas-cierra" onClick={cerrar} aria-label={t("Cerrar", "Close")} title={t("Cerrar", "Close")}><X size={26} strokeWidth={2.6} /></button>}
    </>
  );
}

const Banda = memo(function Banda({ i, sitio, lleno, retraso, e, col, dia, abierta, sale, sola, tab, alterna, est, abrir }) {
  const [sube] = useState(retraso);        // solo cuenta al aparecer
  const { t, dias, dinero } = est, { x, y, w, h } = sitio;
  return (
    <div className="bandas-b" data-c={i % COLORES} data-sube={sube >= 0 || undefined}
      style={{ transform: `translate(${x}px, ${y}px)`, width: w, height: h, animationDelay: sube > 0 ? `${sube * 45}ms` : undefined }}>
      <div className="bandas-lleno" style={{ transform: `scale(${lleno[0]}, ${lleno[1]})` }} />
      {e && (
        <div className="bandas-ev" key={e.id} data-abierta={abierta || undefined} style={{ "--w": `${col.w}px` }}>
          <div className="bandas-dia" aria-hidden="true" style={{ fontSize: dia, left: abierta ? 38 - dia * 0.05 : col.w < 100 ? 8 : 16 }}>
            {e.dia}<span className="bandas-semana">{e.dias === 0 ? t("hoy", "today") : dias[e.semana].slice(0, 3)}</span>
          </div>
          <div className="bandas-nom" aria-hidden="true" style={{ "--dia": `${dia}px` }}>{e.cliente}</div>
          <button type="button" className="bandas-toca" data-ev={i} tabIndex={tab ? 0 : -1} aria-expanded={abierta} title={abierta ? undefined : `${e.cliente}, ${resumenPago(e, t, dinero)}`}
            aria-label={`${e.dias === 0 ? t("Hoy", "Today") : `${dias[e.semana]} ${e.dia}`}, ${e.cliente}, ${resumenPago(e, t, dinero)}`} onClick={() => alterna(e.id)} />
          {(abierta || sale) && <Ficha e={e} w={col.w} fuera={!abierta} sola={sola} est={est} abrir={abrir} cerrar={() => alterna(e.id)} />}
        </div>
      )}
    </div>
  );
});

/** Textos del equipo, encima de sus filas. */
function Filas({ gente, sitios, W, H, activa, est, pagando, pagar }) {
  const { t, dinero, viva } = est, cuerpo = (h) => Math.max(34, Math.min(h * 0.46, H * 0.115, 128)), letraRol = Math.max(15, Math.min(H * 0.024, 26));
  return (
    <ul className="bandas-filas" inert={!activa} aria-label={t("Tu equipo", "Your team")}>
      {gente.map((s, i) => {
        const { y, h } = sitios[i], c = cuerpo(h), rol = [s.rol, W > 1180 && s.eventosMes > 0 && t(`${s.eventosMes} ${s.eventosMes === 1 ? "evento" : "eventos"} este mes`, `${s.eventosMes} ${s.eventosMes === 1 ? "event" : "events"} this month`)].filter(Boolean).join(", ");
        const sitio = W - 72 - (rol ? Math.min(W * 0.23, rol.length * letraRol * 0.56) + 38 : 20) - c * 0.8 * (s.debe > 0 ? anchoMonto(dinero(s.debe)) : 2.2) - (s.debe > 0 ? 26 + letraRol * 6.4 : 0);
        return (
          <li key={s.id} className="bandas-fila" data-c={i % COLORES} style={{ top: y, height: h }}>
            <b style={ajustaNombre(s.nombre, sitio, c)} title={s.nombre}>{s.nombre}</b>
            {rol && <i title={rol}>{rol}</i>}
            <span className="bandas-debe" style={{ fontSize: c * 0.8 }}>{s.debe > 0 ? <Cifra v={s.debe} f={dinero} viva={viva} /> : t("Al día", "All paid")}</span>
            {s.debe > 0 && <button type="button" className="bandas-pagar" data-paga data-testid={`pagar-${s.id}`} disabled={!!pagando} onClick={() => pagar(s.id)} aria-label={t(`Pagar ${dinero(s.debe)} a ${s.nombre}`, `Pay ${dinero(s.debe)} to ${s.nombre}`)}>{t("Pagar", "Pay")}</button>}
          </li>
        );
      })}
    </ul>
  );
}

/** Meses del año encima de sus barras: nombre, vendido, y la línea de la meta. */
function Meses({ metas, sitios, W, H, activa, est, mesHoy, abreMes }) {
  const { t, redondo, meses } = est, alto = Math.max(48, Math.min(76, H * 0.075));
  const raya = rayaMeta(sitios, H);
  return (
    <div className="bandas-meses" inert={!activa} role="group" aria-label={t(`Ventas de ${metas.year}`, `Sales in ${metas.year}`)}>
      {sitios.map((s, i) => {
        const m = metas.meses[i], { abajo, dentro } = etiqueta(s.h, s.meta, alto);
        return (
          <button type="button" key={i} className="bandas-mes" data-c={i % COLORES} data-dentro={dentro || undefined} data-mes={i} style={{ left: s.x, width: s.w }} onClick={() => abreMes(i)} data-testid={`mes-${i}`}
            aria-label={`${meses[i]}: ${t("vendido", "sold")} ${redondo(m.venta)}${m.meta ? `, ${t("meta", "goal")} ${redondo(m.meta)}` : ""}`} aria-current={mesHoy === i ? "date" : undefined}>
            <span style={{ bottom: abajo, height: alto }}><b>{meses[i]}</b>{redondo(m.venta)}</span>
          </button>
        );
      })}
      <div className="bandas-linea" aria-hidden="true">
        <svg width={W} height={H}><path d={raya} className="bandas-corte" /><path d={raya} /></svg>
        {tramosMeta(metas.meses).map(({ desde, n, meta }) => {
          // el rótulo va donde las barras no llegan a la meta: ahí se lee sobre el fondo
          let en = desde; for (let i = desde; i <= desde + n - 3; i++) if (!metas.meses[i].llego && !metas.meses[i + 1].llego) { en = i; if (i > desde) break; }
          return <span key={desde} data-corto={n < 2 || undefined} style={{ left: sitios[en].x, bottom: sitios[en].meta + 5, maxWidth: W - sitios[en].x }}>{n > 2 ? t("Meta del mes, ", "Monthly goal, ") : n > 1 ? t("Meta ", "Goal ") : ""}{redondo(meta)}</span>;
        })}
      </div>
    </div>
  );
}

/** Mide el lienzo. Al cambiar el tamaño de la ventana las bandas van pegadas a ella, sin animarse detrás. */
function useCaja(raiz, tela) {
  const [caja, setCaja] = useState(null);
  useLayoutEffect(() => {
    const el = tela.current, nodo = raiz.current; let reloj;
    const mide = () => { const W = el.clientWidth, H = el.clientHeight; if (W && H) setCaja((c) => (c?.W === W && c?.H === H ? c : { W, H })); };
    mide();
    const ob = new ResizeObserver(() => { nodo.dataset.midiendo = "1"; clearTimeout(reloj); reloj = setTimeout(() => { delete nodo.dataset.midiendo; }, 160); mide(); });
    ob.observe(el);
    return () => { ob.disconnect(); clearTimeout(reloj); };
  }, [raiz, tela]);
  return caja;
}

export default function Bandas({ estudio, vista, ir, abrir, nueva }) {
  const { cargando, error, recargar, es, t, animaciones, hoy, mes, cambiarMes, irHoy, esMesActual, nombreMes, meses, dias, eventos, proximo, resumen, equipo, debeEquipo, metas, cobrar, pagarEquipo, dinero, redondo, simbolo } = estudio;
  const est = useMemo(() => ({ t, dinero, redondo, dias, meses, simbolo, cobrar, viva: animaciones }), [t, dinero, redondo, dias, meses, simbolo, cobrar, animaciones]);
  const raiz = useRef(null), tela = useRef(null), lienzo = useRef(null), mueve = useRef(null);
  const caja = useCaja(raiz, tela), W = caja?.W || 0, H = caja?.H || 0, listo = !cargando && !!caja;
  const clave = `${mes.year}-${mes.month}`;

  // ── banda abierta: la que eligió, o la del próximo evento si es de este mes ──
  const [elegida, setElegida] = useRecordado("bandas.abierta", { clave: "", id: null });
  const abiertaId = elegida.clave === clave ? elegida.id : eventos.length === 1 ? eventos[0].id : eventos.some((e) => e.id === proximo?.id) ? proximo.id : null;
  const abierta = eventos.findIndex((e) => e.id === abiertaId);
  const [paso, setPaso] = useState({ ahora: abiertaId, antes: null });      // la que se cierra se queda un momento para desvanecerse
  if (paso.ahora !== abiertaId) setPaso({ ahora: abiertaId, antes: paso.ahora });
  const alterna = useCallback((id) => setElegida({ clave, id: id === abiertaId ? null : id }), [setElegida, clave, abiertaId]);

  // ── equipo: el orden no cambia mientras se mira (al pagarle a alguien, su fila no salta de sitio) ──
  const [orden, setOrden] = useState({ vista, ids: null });
  if (orden.vista !== vista || (vista === "equipo" && !orden.ids && !cargando)) setOrden({ vista, ids: vista === "equipo" && !cargando ? equipo.map((s) => s.id) : null });
  const gente = useMemo(() => {
    if (!orden.ids) return equipo;
    const puesto = new Map(orden.ids.map((id, i) => [id, i]));
    return [...equipo].sort((a, b) => (puesto.get(a.id) ?? 999) - (puesto.get(b.id) ?? 999));
  }, [equipo, orden.ids]);
  const [pagando, setPagando] = useState(null), ocupado = useRef(false);
  const pagar = async (id) => {
    if (ocupado.current) return;
    ocupado.current = true; setPagando(id || "todos");
    await pagarEquipo(id);
    ocupado.current = false; setPagando(null);
  };

  // ── sitios de las bandas en cada vista ──
  const cols = useMemo(() => columnas(eventos.length, abierta, W, H), [eventos.length, abierta, W, H]);
  const pie = gente.length ? Math.max(60, Math.min(84, H * 0.088)) : 0;
  const fil = useMemo(() => filas(gente.length, W, H - pie), [gente.length, W, H, pie]);
  const bar = useMemo(() => barras(metas.meses, W, H), [metas.meses, W, H]);
  const vacia = listo && ((vista === "agenda" && !eventos.length) || (vista === "equipo" && !gente.length));
  const [cuantas, setCuantas] = useState(12);                               // nunca baja: las que sobran se encogen, no desaparecen
  const hacenFalta = Math.max(eventos.length, gente.length);
  if (hacenFalta > cuantas) setCuantas(hacenFalta);
  const sitio = (i) => {
    if (vacia) return { x: Math.round((Math.min(i, COLORES) * W) / COLORES), y: H - 22, w: i < COLORES ? Math.ceil(W / COLORES) : 0, h: 22 };     // sin nada que mostrar, los colores esperan en el suelo
    // un píxel de más: al moverse, entre dos bandas no se cuela una raya de fondo
    if (vista === "agenda") { const c = cols.sitios[i]; return c ? { ...c, w: c.w + 1 } : { x: cols.total, y: 0, w: 0, h: H }; }
    if (vista === "equipo") { const f = fil.sitios[i]; return f ? { ...f, h: f.h + 1 } : { x: 0, y: Math.max(H, fil.total), w: W, h: 0 }; }
    return bar[i] || { x: bar[i % 12].x, y: H, w: bar[i % 12].w, h: 0 };
  };
  const lleno = (i) => {
    if (vista === "metas" || vacia) return [1, 1];
    if (vista === "agenda") { const e = eventos[i]; return [1, e ? (e.total > 0 ? e.parte : 0) : 1]; }
    const s = gente[i]; return [s && s.debe > 0 ? s.pagado / (s.pagado + s.debe) : 1, 1];
  };
  const ancho = vista === "agenda" && !vacia ? cols.total : W, alto = vista === "equipo" ? Math.max(H, fil.total + pie) : H;

  const [primera] = useState(() => !visita.hecha), [montada, setMontada] = useState(false);
  useEffect(() => { if (listo && !montada) { visita.hecha = true; setMontada(true); } }, [listo, montada]);
  const retraso = (i) => (!montada ? (primera ? Math.min(i, 14) : -1) : Math.min(Math.max(0, i - 12), 10));

  // ── desplazamiento: al abrir una banda o cambiar de vista, el salto del desplazamiento se compensa y se
  //    recorre junto con las bandas (misma curva), así todo se mueve como una sola pieza ──
  const desp = useRef({ x: 0, y: 0 });
  const [bordes, setBordes] = useState("");
  const miraBordes = useCallback(() => {
    const l = lienzo.current; if (!l) return;
    desp.current = { x: l.scrollLeft, y: l.scrollTop };
    setBordes(`${l.scrollLeft > 4 ? "i" : ""}${l.scrollLeft + l.clientWidth < l.scrollWidth - 4 ? "d" : ""}${l.scrollTop + l.clientHeight < l.scrollHeight - 4 ? "b" : ""}`);
  }, []);
  const col = cols.sitios[abierta];
  useLayoutEffect(() => {
    const l = lienzo.current, m = mueve.current; if (!l || !m) return;
    let x = 0; const de = desp.current;
    if (vista === "agenda") {
      const aire = col ? Math.min(col.w, W - col.w) / 4 : 0;
      x = Math.max(0, Math.min(ancho - W, col ? Math.max(Math.min(de.x, col.x - aire), col.x + col.w + aire - W) : de.x));
    }
    l.scrollTo({ left: x, top: vista === "equipo" ? de.y : 0, behavior: "instant" });
    const dx = l.scrollLeft - de.x, dy = l.scrollTop - de.y;
    if ((dx || dy) && raiz.current.dataset.midiendo === undefined) {
      const va = new DOMMatrix(getComputedStyle(m).transform);
      m.style.transitionProperty = "none"; m.style.transform = `translate(${va.e + dx}px, ${va.f + dy}px)`;
      void m.offsetWidth; m.style.transitionProperty = ""; m.style.transform = "none";
    }
    miraBordes();
  }, [vista, clave, col, ancho, alto, W, H, listo, miraBordes]);

  const suave = useCallback((x) => { const l = lienzo.current; l.scrollTo({ left: x, behavior: animaciones && !sinMovimiento() ? "smooth" : "instant" }); }, [animaciones]);
  // rueda = de lado; con el ratón se arrastra la tira
  const agarre = useRef(null), arrastro = useRef(false);
  useEffect(() => {
    const l = lienzo.current; if (!l || vista !== "agenda") return;
    let meta = null, reloj;
    const rueda = (ev) => {
      if (ev.ctrlKey || l.scrollWidth <= l.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      ev.preventDefault();
      const d = ev.deltaY * (ev.deltaMode === 1 ? 40 : 1), tope = l.scrollWidth - l.clientWidth;
      if (Math.abs(d) < 50) { l.scrollLeft += d; meta = null; return; }                       // panel táctil: ya viene suave
      meta = Math.max(0, Math.min(tope, (meta ?? l.scrollLeft) + d * 1.6)); suave(meta);
      clearTimeout(reloj); reloj = setTimeout(() => { meta = null; }, 250);
    };
    l.addEventListener("wheel", rueda, { passive: false });
    return () => { l.removeEventListener("wheel", rueda); clearTimeout(reloj); };
  }, [vista, suave, listo]);
  const agarra = (ev) => { arrastro.current = false; if (ev.button || ev.pointerType !== "mouse" || vista !== "agenda" || ev.target.closest(".bandas-ficha")) return; agarre.current = { x0: ev.clientX, s0: lienzo.current.scrollLeft, x: ev.clientX, t: ev.timeStamp, v: 0 }; };
  const arrastra = (ev) => {
    const a = agarre.current; if (!a) return;
    if (!ev.buttons) { agarre.current = null; return; }
    if (!arrastro.current && (Math.abs(ev.clientX - a.x0) < 7 || lienzo.current.scrollWidth <= lienzo.current.clientWidth)) return;
    if (!arrastro.current) { arrastro.current = true; lienzo.current.setPointerCapture(ev.pointerId); }
    const dt = Math.max(1, ev.timeStamp - a.t); a.v = a.v * 0.6 + ((a.x - ev.clientX) / dt) * 0.4; a.x = ev.clientX; a.t = ev.timeStamp;
    lienzo.current.scrollLeft = a.s0 + a.x0 - ev.clientX;
  };
  const suelta = (ev) => { const a = agarre.current; agarre.current = null; if (a && arrastro.current && ev.timeStamp - a.t < 80 && Math.abs(a.v) > 0.3) suave(lienzo.current.scrollLeft + a.v * 260); };

  // ── teclado ──
  const teclas = useRef(null);
  useEffect(() => {
    teclas.current = (ev) => {
      const r = raiz.current, a = document.activeElement;
      if (ev.defaultPrevented || ev.ctrlKey || ev.altKey || ev.metaKey || !r || (a !== document.body && !r.contains(a)) || a.closest(".if-mas")) return;
      const caja0 = r.getBoundingClientRect(); if (!r.contains(document.elementFromPoint(caja0.left + caja0.width / 2, caja0.top + caja0.height / 2))) return;   // hay un formulario encima
      const escribe = a.matches("input"), k = ev.key;
      if (k === "Escape" && vista === "agenda" && abierta >= 0 && eventos.length > 1) { ev.preventDefault(); alterna(abiertaId); r.querySelector(`[data-ev="${abierta}"]`)?.focus({ preventScroll: true }); return; }
      if (escribe) return;
      if ((k === "PageUp" || k === "PageDown") && vista !== "equipo") { ev.preventDefault(); cambiarMes((k === "PageUp" ? -1 : 1) * (vista === "metas" ? 12 : 1)); return; }
      const [marca, menos, mas] = vista === "equipo" ? ["[data-paga]", "ArrowUp", "ArrowDown"] : [vista === "agenda" ? "[data-ev]" : "[data-mes]", "ArrowLeft", "ArrowRight"];
      if (![menos, mas, "Home", "End"].includes(k)) return;
      const l = [...r.querySelectorAll(marca)]; if (!l.length) return;
      const en = l.indexOf(a) >= 0 ? l.indexOf(a) : vista === "agenda" ? abierta : -1;
      const va = k === "Home" ? 0 : k === "End" ? l.length - 1 : Math.max(0, Math.min(l.length - 1, en < 0 ? (k === mas ? 0 : l.length - 1) : en + (k === mas ? 1 : -1)));
      ev.preventDefault(); l[va].focus({ preventScroll: vista === "agenda" && abierta >= 0 });
      if (vista === "agenda" && abierta >= 0) setElegida({ clave, id: eventos[va].id });
    };
  });
  useEffect(() => { const on = (ev) => teclas.current?.(ev); window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on); }, []);

  const abreMes = (m) => { cambiarMes({ year: metas.year, month: m }); ir("agenda"); };
  const verProximo = () => { const y = +proximo.fecha.slice(0, 4), m = +proximo.fecha.slice(5, 7) - 1; setElegida({ clave: `${y}-${m}`, id: proximo.id }); cambiarMes({ year: y, month: m }); };
  const [probando, setProbando] = useState(false);
  const reintenta = async () => { setProbando(true); await recargar(); setProbando(false); };
  const deOtroAno = String(mes.year) !== hoy.slice(0, 4), enMetas = vista === "metas", d = enMetas ? 12 : 1;
  const anterior = enMetas ? t("Año anterior", "Previous year") : t("Mes anterior", "Previous month"), siguiente = enMetas ? t("Año siguiente", "Next year") : t("Mes siguiente", "Next month");
  const sinDatos = !!error && cargando;

  return (
    <div className="bandas" ref={raiz} data-testid="if-bandas" data-vista={vista}>
      <header className="bandas-cab">
        <Marca className="bandas-marca" />
        {vista !== "equipo" && (
          <span className="bandas-pasos">
            <button type="button" onClick={() => cambiarMes(-d)} aria-label={anterior} title={anterior} data-testid="mes-antes"><ChevronLeft size={26} strokeWidth={2.6} /></button>
            <button type="button" onClick={() => cambiarMes(d)} aria-label={siguiente} title={siguiente} data-testid="mes-despues"><ChevronRight size={26} strokeWidth={2.6} /></button>
          </span>
        )}
        <h1 className="bandas-titulo" key={vista === "equipo" ? "equipo" : enMetas ? `a${mes.year}` : clave}>
          {enMetas ? mes.year : vista === "agenda" ? <>{nombreMes}{deOtroAno && <small> {mes.year}</small>}</>
            : debeEquipo > 0 ? <>{t("Les debes ", "You owe ")}<Cifra v={debeEquipo} f={dinero} viva={animaciones} /></> : gente.length ? t("Equipo al día", "Team all paid") : t("Equipo", "Team")}
        </h1>
        {(enMetas ? deOtroAno : vista === "agenda" && !esMesActual) && <button type="button" className="bandas-hoy" onClick={irHoy} data-testid="mes-hoy">{enMetas ? t("Este año", "This year") : t("Hoy", "Today")}</button>}
        {vista === "agenda" && resumen.n > 0 && <span className="bandas-resumen">{t(`${resumen.n} ${resumen.n === 1 ? "evento" : "eventos"}`, `${resumen.n} ${resumen.n === 1 ? "event" : "events"}`)}<br />{resumen.falta > 0 ? t(`faltan ${dinero(resumen.falta)}`, `${dinero(resumen.falta)} left`) : t("todo cobrado", "all collected")}</span>}
        <nav className="bandas-nav" aria-label={t("Vistas", "Views")}>
          {[["agenda", "dashboard", t("Eventos", "Events")], ["equipo", "socios", t("Equipo", "Team")], ["metas", "metas", t("Metas", "Goals")]].map(([v, id, n]) => (
            <button type="button" key={v} data-testid={`nav-${id}`} aria-current={vista === v ? "page" : undefined} onClick={() => ir(v)}>{n}</button>
          ))}
        </nav>
        <button type="button" className="bandas-nueva" data-testid="new-event-btn" onClick={() => nueva()}>{t("Nueva reserva", "New booking")}</button>
        <MenuMas className="bandas-mas" />
      </header>

      <div className="bandas-tela" ref={tela}>
        <div className="bandas-lienzo" ref={lienzo} onScroll={miraBordes} onPointerDown={agarra} onPointerMove={arrastra} onPointerUp={suelta} onPointerCancel={suelta}
          onClickCapture={(ev) => { if (arrastro.current) { arrastro.current = false; ev.stopPropagation(); ev.preventDefault(); } }}>
          {listo && (
            <div className="bandas-pista" style={{ width: ancho, height: alto }}>
              <div className="bandas-mueve" ref={mueve}>
                <div className="bandas-todas" role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)} inert={vista !== "agenda"}>
                  {Array.from({ length: Math.max(cuantas, hacenFalta) }, (_, i) => {
                    const e = eventos[i], c = cols.sitios[i];
                    return <Banda key={i} i={i} sitio={sitio(i)} lleno={lleno(i)} retraso={retraso(i)} e={e} col={c} dia={e && Math.round(cuerpoDia(e.dia, c.w, H, i === abierta))} abierta={i === abierta} sale={!!e && e.id === paso.antes} sola={eventos.length === 1} tab={i === Math.max(0, abierta)} alterna={alterna} est={est} abrir={abrir} />;
                  })}
                </div>
                <Filas gente={gente} sitios={fil.sitios} W={W} H={H} activa={vista === "equipo"} est={est} pagando={pagando} pagar={pagar} />
              </div>
            </div>
          )}
        </div>

        {listo && <Meses metas={metas} sitios={bar} W={W} H={H} activa={enMetas} est={est} mesHoy={+hoy.slice(0, 4) === metas.year ? +hoy.slice(5, 7) - 1 : -1} abreMes={abreMes} />}
        {listo && enMetas && (metas.hay || metas.venta > 0) && (
          <div className="bandas-anual">
            {metas.hay ? <p>{t("Vendido ", "Sold ")}<b>{redondo(metas.venta)}</b>{metas.anual > 0 && <>{t(" de ", " of ")}<b>{redondo(metas.anual)}</b></>}{tramosMeta(metas.meses).every((x) => x.n < 2) && t(". La raya es la meta de cada mes", ". The line is each month’s goal")}</p>
              : <p className="bandas-tarde">{t("Vendido ", "Sold ")}<b>{redondo(metas.venta)}</b>. {t(`No hay metas para ${metas.year}.`, `No goals for ${metas.year}.`)}</p>}
            <button type="button" className="bandas-pildora" onClick={() => ir("/metas?clasico=1")} data-testid="cambiar-metas">{metas.hay ? t("Cambiar metas", "Change goals") : t("Poner metas", "Set goals")}</button>
          </div>
        )}
        {listo && vista === "equipo" && gente.length > 0 && (
          <div className="bandas-pie" style={{ height: pie }}>
            <button type="button" className="bandas-pildora" onClick={() => ir("/socios?clasico=1")} data-testid="administrar-equipo">{t("Administrar equipo", "Manage team")}</button>
            {gente.filter((s) => s.debe > 0).length > 1 && <button type="button" className="bandas-negra" disabled={!!pagando} onClick={() => pagar(null)} data-testid="pagar-todos">{pagando === "todos" ? t("Pagando", "Paying") : t("Pagar a todos", "Pay everyone")}</button>}
          </div>
        )}
        {vista === "agenda" && bordes.includes("i") && <button type="button" tabIndex={-1} className="bandas-lado" data-lado="i" onClick={() => suave(lienzo.current.scrollLeft - W * 0.7)} aria-label={t("Eventos anteriores", "Earlier events")}><ChevronLeft size={28} strokeWidth={2.6} /></button>}
        {vista === "agenda" && bordes.includes("d") && <button type="button" tabIndex={-1} className="bandas-lado" data-lado="d" onClick={() => suave(lienzo.current.scrollLeft + W * 0.7)} aria-label={t("Más eventos", "More events")}><ChevronRight size={28} strokeWidth={2.6} /></button>}
        {vista === "equipo" && bordes.includes("b") && <button type="button" tabIndex={-1} className="bandas-lado" data-lado="b" style={{ bottom: pie + 12 }} onClick={() => lienzo.current.scrollBy({ top: H * 0.6, behavior: animaciones && !sinMovimiento() ? "smooth" : "instant" })} aria-label={t("Más personas", "More people")}><ChevronDown size={28} strokeWidth={2.6} /></button>}

        {vacia && vista === "agenda" && (
          <div className="bandas-vacio" key={clave}>
            <h2>{t(`Nada en ${nombreMes.toLowerCase()}`, `Nothing in ${nombreMes}`)}</h2>
            <p>{proximo ? t(`Lo próximo es ${proximo.cliente}, el ${proximo.dia} de ${meses[+proximo.fecha.slice(5, 7) - 1].toLowerCase()}.`, `Next up is ${proximo.cliente}, on ${meses[+proximo.fecha.slice(5, 7) - 1]} ${proximo.dia}.`) : t("Cuando agregues una reserva, aquí aparece su banda y se llena con cada pago.", "When you add a booking, its stripe shows up here and fills with every payment.")}</p>
            <span>
              <button type="button" className="bandas-negra" onClick={() => nueva(esMesActual ? undefined : iso(mes.year, mes.month, 1))} data-testid="crear-primera">{t("Crear una reserva", "Create a booking")}</button>
              {proximo && <button type="button" className="bandas-pildora" onClick={verProximo} data-testid="ver-proximo">{t("Ver lo próximo", "See what is next")}</button>}
            </span>
          </div>
        )}
        {listo && enMetas && !metas.hay && !metas.venta && (
          <div className="bandas-vacio bandas-tarde" key={metas.year}>
            <h2>{t(`Sin metas para ${metas.year}`, `No goals for ${metas.year}`)}</h2>
            <p>{t("Pon cuánto quieres vender cada mes y aquí verás qué tan cerca vas.", "Set how much you want to sell each month and see here how close you are.")}</p>
            <span><button type="button" className="bandas-negra" onClick={() => ir("/metas?clasico=1")} data-testid="cambiar-metas">{t("Poner metas", "Set goals")}</button></span>
          </div>
        )}
        {vacia && vista === "equipo" && (
          <div className="bandas-vacio">
            <h2>{t("Aún no tienes equipo", "You have no team yet")}</h2>
            <p>{t("Agrega a las personas que trabajan contigo para saber cuánto les debes.", "Add the people who work with you to know how much you owe them.")}</p>
            <span><button type="button" className="bandas-negra" onClick={() => ir("/socios?clasico=1")} data-testid="administrar-equipo">{t("Administrar equipo", "Manage team")}</button></span>
          </div>
        )}
        {sinDatos && (
          <div className="bandas-vacio" role="alert">
            <h2>{t("No se cargó tu agenda", "Your schedule did not load")}</h2>
            <p>{error}</p>
            <span><button type="button" className="bandas-negra" disabled={probando} onClick={reintenta} data-testid="reintentar">{t("Volver a intentar", "Try again")}</button></span>
          </div>
        )}
        {cargando && !sinDatos && <div className="bandas-espera" role="status" lang={es ? "es" : "en"}>{t("Cargando", "Loading")}</div>}
      </div>
    </div>
  );
}
