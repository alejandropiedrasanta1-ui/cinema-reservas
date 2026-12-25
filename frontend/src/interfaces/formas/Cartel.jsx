// La agenda: un cartel de módulos sin separaciones. El elegido se abre y los demás se reacomodan a su alrededor.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { diasDelMes, useRecordado } from "../useEstudio";
import { Cobro } from "../base/piezas";
import { Adorno, cuando, escala, Figura, Puntos, suma } from "./figuras";

/** Reparte la ventana en celdas y pone cada módulo: mes, total, el abierto y los demás por fecha; lo que sobra es dibujo. */
function reticula(eventos, abierto, W, H) {
  const otros = eventos.filter((e) => e !== abierto), n = otros.length; let C, R, ch, cw, mc, mr, sc, sr;
  for (let t = 12; ; t++) {
    C = Math.max(4, Math.min(Math.floor(W / 104), Math.round(Math.sqrt((t * W) / H)))); R = Math.max(3, Math.round(t / C)); cw = W / C; ch = Math.max(104, H / R);
    mc = Math.min(C - 1, Math.ceil(600 / cw)); mr = ch < 130 ? 2 : 1; sc = Math.ceil(500 / cw); sr = Math.min(R - mr, Math.ceil(470 / ch));
    if (C * R - (mc + 1) * mr - sc * sr >= n + Math.max(1, Math.round(n * .3)) || t > 160) break;
  }
  const ocupa = Array.from({ length: R }, () => Array(C).fill(false)), mods = [], cabe = (c, r, w, h) => { if (c + w > C || r + h > R) return false; for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (ocupa[y][x]) return false; return true; };
  const pon = (k, c, r, w, h, mas) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) ocupa[y][x] = true; const x = Math.round(c * cw), y = Math.round(r * ch); mods.push({ k, x, y, w: Math.round((c + w) * cw) - x, h: Math.round((r + h) * ch) - y, forma: `${Math.min(2, w)}${Math.min(2, h)}`, ...mas }); };
  pon("mes", 0, 0, mc, mr); pon("total", mc, 0, 1, mr);
  // el abierto queda lo más cerca posible de su sitio por fecha
  const lugar = eventos.length > 1 && abierto ? eventos.indexOf(abierto) / (eventos.length - 1) : 0; let mejor = null;
  for (let r = 0; r <= R - sr; r++) for (let c = 0; c <= C - sc; c++) if (cabe(c, r, sc, sr)) { const d = Math.abs((r * C + c) / Math.max(1, (R - sr) * C + C - sc) - lugar); if (!mejor || d < mejor.d) mejor = { c, r, d }; }
  if (mejor) pon(abierto?.id || "vacio", mejor.c, mejor.r, sc, sr, { e: abierto, abierto: true });
  let sobra = ocupa.flat().filter((x) => !x).length - n; sobra -= Math.round(sobra * .28);
  const talla = new Map(); [...otros].sort((a, b) => a.pasado - b.pasado || Math.abs(a.dias) - Math.abs(b.dias)).forEach((e, i) => { const [w, h] = i === 0 && sobra > 4 ? [2, 2] : i % 2 ? [1, 2] : [2, 1]; if (w * h - 1 <= sobra) { talla.set(e, [w, h]); sobra -= w * h - 1; } });
  let k = 0; for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (ocupa[r][c]) continue; const e = otros[k]; if (!e) { pon(`d${mods.length}`, c, r, 1, 1, { dibujo: true }); continue; } k++;
    const [w, h] = talla.get(e) || [1, 1], [a, b] = [[w, h], [2, 1], [1, 2], [1, 1]].find(([x, y]) => x * y <= w * h && cabe(c, r, x, y)); pon(e.id, c, r, a, b, { e });
  }
  return { mods, alto: Math.round(R * ch) };
}

export default function Cartel({ estudio, abrir, nueva, color }) {
  const { t, eventos, dias, nombreMes, mes, cambiarMes, irHoy, esMesActual, proximo, resumen, dinero, redondo, quieto } = estudio, [sel, setSel] = useRecordado("formas-sel", null);
  const e = eventos.find((x) => x.id === sel) || eventos.find((x) => x.id === proximo?.id) || eventos[0] || null, clave = mes.year * 12 + mes.month;
  const ref = useRef(null), [m, setM] = useState(null), previo = useRef(null), foco = useRef(false), [antes, setAntes] = useState(null), [llega, setLlega] = useState(true);
  useLayoutEffect(() => { const el = ref.current, mide = () => setM((a) => (a && a.w === el.clientWidth && a.h === el.clientHeight ? a : { w: el.clientWidth, h: el.clientHeight })); mide(); const o = new ResizeObserver(mide); o.observe(el); return () => o.disconnect(); }, []);
  const d = useMemo(() => (m ? reticula(eventos, e, m.w, m.h) : null), [eventos, e, m]);
  // al cambiar de mes, los planos de antes se quedan debajo mientras entran los nuevos; al elegir otro, cada módulo viaja desde donde estaba
  useLayoutEffect(() => {
    if (!d) return; if (foco.current) { foco.current = false; ref.current.querySelector(".fo-abierto")?.focus({ preventScroll: true }); }      // el teclado sigue dentro del que se abrió
    const a = previo.current; previo.current = { clave, m, mods: d.mods }; if (!a || quieto) return;
    if (a.clave !== clave) { setAntes({ mods: a.mods, dir: clave > a.clave ? 1 : -1 }); setLlega(true); return; } if (a.m !== m) return;
    const viejo = new Map(a.mods.map((x) => [x.k, x])), op = { duration: 520, easing: "cubic-bezier(.65,0,.35,1)" };
    for (const el of ref.current.querySelectorAll("[data-k]")) {
      const n = d.mods.find((x) => x.k === el.dataset.k), v = viejo.get(el.dataset.k); if (!n || !v || (n.x === v.x && n.y === v.y && n.w === v.w && n.h === v.h)) continue;
      el.dataset.mueve = ""; el.animate([{ translate: `${v.x - n.x}px ${v.y - n.y}px` }, { translate: "0 0" }], op).onfinish = () => { delete el.dataset.mueve; }; el.firstElementChild.animate([{ transform: `scale(${v.w / n.w}, ${v.h / n.h})` }, { transform: "none" }], op);
      if (n.w !== v.w || n.h !== v.h) el.lastElementChild.animate([{ opacity: 0 }, { opacity: 0, offset: .4 }, { opacity: 1 }], op);
    }
  }, [d, clave, m, quieto]);
  useEffect(() => { if (!llega || !d) return undefined; const x = setTimeout(() => { setLlega(false); setAntes(null); }, 1100); return () => clearTimeout(x); }, [llega, d, clave]);
  const caja = (x, i) => ({ "data-k": x.k, "data-forma": x.forma, style: { left: x.x, top: x.y, width: x.w, height: x.h, "--i": i, "--k": x.e ? escala(x.e) : 1 } });
  return <div className="fo-cartel" ref={ref} data-llega={llega || undefined} style={{ "--dir": antes?.dir ?? 1 }} role="group" aria-label={t(`Eventos de ${nombreMes}`, `Events in ${nombreMes}`)}>
    {antes && <div className="fo-antes" aria-hidden="true">{antes.mods.map((x) => <i key={x.k} className={x.k === "mes" ? "fo-p2" : x.k === "total" ? "fo-p5" : x.e ? color(x.e) : "fo-p5"} style={{ left: x.x, top: x.y, width: x.w, height: x.h }} />)}</div>}
    {d && <div style={{ height: d.alto }}>{d.mods.map((x, i) => {
      if (x.k === "mes") return <header key="mes" className="fo-mod fo-mes fo-p2" {...caja(x, i)}><span className="fo-plano" /><div className="fo-dentro"><h2 data-testid="if-mes" style={{ "--c": nombreMes.length }}><span>{nombreMes}</span> <small>{mes.year}</small></h2>
        <div className="fo-dias" aria-hidden="true">{Array.from({ length: diasDelMes(mes.year, mes.month) }, (_, k) => { const suyos = eventos.filter((q) => q.dia === k + 1); return <i key={k} className={suyos[0] ? color(suyos[0]) : ""} data-hay={suyos.length || undefined} data-hoy={(esMesActual && k + 1 === +estudio.hoy.slice(8)) || undefined} style={{ "--i": k }}>{suyos.length > 0 && <small>{k + 1}</small>}</i>; })}</div><span className="fo-pasos">{!esMesActual && <button type="button" onClick={irHoy} data-testid="if-hoy">{t("Hoy", "Today")}</button>}<button type="button" onClick={() => cambiarMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="if-mes-ant"><ChevronLeft /></button><button type="button" onClick={() => cambiarMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="if-mes-sig"><ChevronRight /></button></span></div></header>;
      if (x.k === "total") return <section key="total" className="fo-mod fo-total fo-p5" {...caja(x, i)}><span className="fo-plano" /><div className="fo-dentro"><svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M50 100A50 50 0 0 1 150 100" pathLength="1" /><path d="M50 100A50 50 0 0 1 150 100" pathLength="1" style={{ "--v": resumen.total ? resumen.cobrado / resumen.total : 0 }} /></svg>{[[t("Cobrado", "Collected"), resumen.cobrado], [t("Falta", "Left"), resumen.falta]].map(([a, b]) => <p key={a}>{a}<b style={{ "--c": redondo(b).length }}>{redondo(b)}</b></p>)}</div></section>;
      if (x.dibujo) { const n = suma(`${clave}${x.k}`); return <div key={`${clave}${x.k}`} className={`fo-mod fo-p${[0, 1, 4, 3, 6, 5, 2][(n >>> 7) % 7]}`} {...caja(x, i)} aria-hidden="true"><span className="fo-plano" /><div className="fo-dentro"><Adorno n={n} /></div></div>; }
      if (!x.e) return <article key="vacio" className="fo-mod fo-vacio fo-p1" {...caja(x, i)}><span className="fo-plano" /><div className="fo-dentro"><h3>{t("Sin eventos", "No events")}</h3><button type="button" onClick={() => nueva()}>{t("Agregar el primero", "Add the first one")}</button></div></article>;
      if (x.abierto) return <Abierto key={`a${x.k}`} e={x.e} estudio={estudio} abrir={abrir} caja={caja(x, i)} color={color(x.e)} />;
      return <button key={x.k} type="button" className={`fo-mod fo-ev ${color(x.e)}`} {...caja(x, i)} data-testid={`ev-${x.k}`} onClick={() => { foco.current = true; setSel(x.k); }} aria-label={`${x.e.cliente}, ${x.e.tipoNombre}, ${dias[x.e.semana]} ${x.e.dia} ${x.e.hora}, ${cuando(x.e, t)}, ${x.e.falta > 0 ? t(`falta ${dinero(x.e.falta)}`, `${dinero(x.e.falta)} left`) : t("pagado", "paid")}`}><span className="fo-plano" />
        <span className="fo-dentro"><Figura e={x.e} /><span className="fo-alto"><span>{dias[x.e.semana].slice(0, 3)}</span><span>{x.e.hora}</span><Puntos n={x.e.invitados} /></span><span className="fo-bajo"><b>{x.e.dia}</b><strong>{x.e.cliente}</strong><small>{x.e.falta > 0 ? `${t("Falta", "Left")} ${dinero(x.e.falta)}` : t("Pagado", "Paid")}</small></span></span></button>;
    })}</div>}
  </div>;
}

function Abierto({ e, estudio, abrir, caja, color }) {
  const { t, dias, dinero, quieto } = estudio, ref = useRef(null), falta = useRef(e.falta), [fiesta, setFiesta] = useState(false);
  // al cobrar, las losetas dan una vuelta por piezas; si ya no falta nada encajan en el círculo y una onda llena el módulo
  useEffect(() => {
    const antes = falta.current; falta.current = e.falta; if (quieto || e.falta >= antes) return undefined;
    if (e.falta > 0) { ref.current.querySelectorAll(".fo-fig g").forEach((g, i) => g.querySelectorAll("path").forEach((p) => p.animate([{ rotate: "0deg" }, { rotate: "360deg" }], { duration: 850, delay: i * 70, easing: "cubic-bezier(.65,0,.35,1)" }))); return undefined; }
    setFiesta(true); const x = setTimeout(() => setFiesta(false), 1350); return () => clearTimeout(x);
  }, [e.falta, quieto]);
  return <article ref={ref} className={`fo-mod fo-abierto ${color}`} tabIndex={-1} {...caja} data-testid={`ev-${e.id}`}><span className="fo-plano" /><div className="fo-dentro">
    <Figura e={e} />{fiesta && <div className="fo-fiesta" aria-hidden="true"><i /><b>{t("Pagado", "Paid")}</b></div>}
    <div className="fo-cuerpo"><p className="fo-dia"><b>{e.dia}</b><span>{dias[e.semana]}<br />{e.hora}</span></p><Puntos n={e.invitados} />
      <h3 style={{ "--c": Math.max(...e.cliente.split(" ").map((x) => x.length)) }}>{e.cliente}</h3><p>{[e.tipoNombre, cuando(e, t).toLowerCase()].join(", ")}</p><p>{[e.lugar, e.paquete].filter(Boolean).join(", ")}</p>{e.equipo.length > 0 && <p>{t("Van", "Crew:")} {e.equipo.map((p) => p.nombre.split(" ")[0]).join(", ")}</p>}
      <p className="fo-dinero"><span>{e.falta > 0 ? t("Falta", "Left") : t("Pagado", "Paid")}<b>{dinero(e.falta > 0 ? e.falta : e.total)}</b></span>{e.falta > 0 && <span>{t("Pagó", "Paid")}<b>{dinero(e.pagado)}</b></span>}</p></div>
    <div className="fo-tira"><Cobro estudio={estudio} e={e} /><button type="button" className="fo-abrir" onClick={() => abrir(e.id)} data-testid="ev-abrir">{t("Abrir", "Open")}</button></div></div></article>;
}
