// Los otros módulos del rack: la ficha, los amplificadores del equipo, el ecualizador de metas y los selectores de las páginas.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import Numero from "@/components/motion/Numero";
import { useFicha } from "../base/useFicha";
import { useMetas } from "../base/listas";
import { Acciones, Asignar, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Guardar, Lugares, Mensaje, SinFicha, useSocios } from "../base/piezas";
import { Cables, Cifron, Medidor, pasoDe, Perilla, Tornillos, useArrastre, useGolpe, Vumetro } from "./Mandos";
import { cuando, estadoDe, iniciales } from "./textos";

export function Rack({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero, redondo, dias, meses, quieto } = estudio, e = f.e, g = useGolpe(e, quieto);
  const lista = useMemo(() => (e?.equipo || []).map((p) => ({ k: p.id, listo: p.pagado })), [e]);
  if (!e) return <SinFicha f={f} estudio={estudio} ir={ir} className="co-mod co-nada" />;
  const parte = (n) => (e.total > 0 ? n / e.total : 0);
  return <div className="co-ficha" data-testid="ficha" data-estado={estadoDe(e)}>
    <header className="co-mod co-cabecera"><Tornillos /><button type="button" className="co-tecla" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft size={22} /></button><h1 className="co-cinta"><span>{e.cliente}</span></h1><p><i aria-hidden="true" />{e.tipoNombre}{e.fecha && `, ${dias[e.semana]} ${e.dia} ${t("de ", "")}${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}`}</p><Guardar f={f} estudio={estudio} className="co-tecla co-guardar" /></header>
    <section className="co-mod co-principal"><Tornillos />
      <div className="co-lcd co-datos">{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</div>
      <div className="co-perillas">
        <div><Perilla v={e.dias === null || e.pasado ? 0 : Math.max(0.03, e.dias / 60)} tam={74} n={17} /><span>{t("Faltan", "Left")}<b>{cuando(e, t)}</b></span></div>
        <div><Perilla v={parte(f.costoEquipo)} tam={74} n={17} /><span>{t("Equipo", "Team")}<b>{redondo(f.costoEquipo)}</b></span></div>
        <div><Perilla v={parte(f.queda)} tam={74} n={17} /><span>{t("Te queda", "You keep")}<b>{redondo(f.queda)}</b></span></div>
      </div>
    </section>
    <section className="co-mod co-ganancia" data-entra={g ? "" : undefined}><Tornillos />
      <div className="co-lcd"><span>{e.falta > 0 ? t("Debe", "Owes") : t("Pagado", "Paid")}</span>{g && !g.lleno ? <strong>+{redondo(g.suma)}</strong> : <Cifron valor={e.falta > 0 ? e.falta : e.total} formato={dinero} />}</div>
      <div className="co-dial"><Perilla naranja v={e.parte} n={41} tam={210} vuelta={g?.lleno} /><small>0</small><small>100</small></div>
      <p><b><Numero value={e.pagado} format={dinero} /></b> {t("de", "of")} {dinero(e.total)}</p>
      <div className="co-cobro"><Cobro estudio={estudio} e={e} /></div>
    </section>
    <div className="co-mod co-botones"><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /></div>
    <section className="co-mod co-cableado"><Tornillos /><h2>{t("Equipo", "Team")}</h2>
      <div className="co-salidas" aria-hidden="true">{e.equipo.map((p) => <i key={p.id} className="co-jack" data-sale={p.id} />)}{Array.from({ length: Math.max(0, 6 - e.equipo.length) }, (_, i) => <i key={i} className="co-jack" />)}</div>
      <EquipoFicha f={f} estudio={estudio} persona={(p, bot) => <><i className="co-jack" data-llega={p.id} aria-hidden="true" /><span className="co-quien"><b>{p.nombre}</b><small>{p.rol}</small></span><span className="b-dinero">{dinero(p.pago)}</span>{bot}</>} />
      <Cables lista={lista} /></section>
    <section className="co-mod co-rutas"><Tornillos /><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></section>
    <section className="co-mod co-bandeja"><Tornillos /><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></section>
  </div>;
}

/** Cada persona es un amplificador: la aguja marca lo que le debes. */
export function Amplificadores({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, redondo, pagarEquipo, todos, quieto } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null);
  const mayor = Math.max(1, ...equipo.map((p) => p.debe)), activo = Math.max(1, ...equipo.map((p) => p.eventos)), pagado = equipo.reduce((a, p) => a + p.pagado, 0);
  return <>
    <header className="co-mod co-general"><Tornillos /><h1>{t("Equipo", "Team")}</h1><Perilla naranja v={pagado + debeEquipo > 0 ? pagado / (pagado + debeEquipo) : 0} n={25} tam={84} />
      <div className="co-lcd"><span>{debeEquipo > 0 ? t("Debes", "You owe") : t("Al día", "All paid")}</span><Cifron valor={debeEquipo} formato={dinero} /></div>
      {debeEquipo > 0 && <button type="button" className="co-tecla co-fuerte" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="co-tecla" onClick={s.nuevo} data-testid="socio-nuevo">{t("Agregar a alguien", "Add someone")}</button></header>
    <div className="co-amplis">{equipo.map((p, i) => { const suyos = ver === p.id ? todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)) : [];
      return <article key={p.id} className="co-mod co-ampli" data-debe={p.debe > 0 || undefined} data-testid={`socio-${p.id}`} style={{ "--i": Math.min(i, 9) }}><Tornillos />
        <header><i aria-hidden="true" />{p.foto && <img src={p.foto} alt="" />}<h2 className="co-cinta"><span>{p.nombre}</span></h2><span>{p.rol}</span><button type="button" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={16} /></button><button type="button" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={16} /></button></header>
        {ver === p.id ? <ul>{suyos.slice(0, 30).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}><b>{e.fecha.slice(8, 10)}/{e.fecha.slice(5, 7)}</b> {e.cliente}</button><button type="button" className="co-luz" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>
          : <div className="co-frente"><Vumetro v={p.debe / mayor} quieto={quieto} alto="mal"><small>{t("Le debes", "You owe")}</small><b><Numero value={p.debe} format={redondo} /></b></Vumetro>
            <div className="co-mando"><Perilla v={p.eventos / activo} n={17} tam={96} /><span><b>{p.eventos}</b> {p.eventos === 1 ? t("evento", "event") : t("eventos", "events")}</span></div>
            <div className="co-rejilla"><b aria-hidden="true">{iniciales(p.nombre)}</b><span>{redondo(p.pagado)} {t("pagados", "paid")}</span></div></div>}
        <footer>{p.debe > 0 && <button type="button" className="co-tecla co-fuerte" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}{p.eventos > 0 && <button type="button" className="co-tecla" onClick={() => setVer(ver === p.id ? null : p.id)} aria-expanded={ver === p.id} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}<Asignar estudio={estudio} socio={p} /></footer>
      </article>; })}
      {!equipo.length && <button type="button" className="co-mod co-sin" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button>}</div>{s.formulario}</>;
}

const bonito = (n) => { const b = 10 ** Math.floor(Math.log10(Math.max(1, n))); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => x * b).find((x) => x >= n) || n; };
/** Metas: doce bandas. Los leds son lo vendido y la tapa, la meta (se arrastra). */
export function Ecualizador({ estudio }) {
  const m = useMetas(estudio), { t, redondo, quieto } = estudio, tope = bonito(Math.max(1, ...m.meses.map((x) => Math.max(x.va, m.gastos ? 0 : x.meta)))), [sube, setSube] = useState(quieto);
  useEffect(() => { if (sube) return undefined; const x = setTimeout(() => setSube(true), 160); return () => clearTimeout(x); }, [sube]);
  const con = m.meses.filter((x) => x.va > 0), alto = Math.max(0, ...con.map((x) => x.va)), medio = con.length ? m.va / con.length : 0, gasto = (n) => (sube ? n / tope : 0);
  const curva = (k) => m.meses.map((x, i) => [i * 100 + 50, 96 - (x[k] / tope) * 88]).reduce((d, [x, y], i, l) => (i ? `${d}C${x - 50} ${l[i - 1][1]},${x - 50} ${y},${x} ${y}` : `M0 ${y}L${x} ${y}`), "") + `L1200 ${(96 - (m.meses[11][k] / tope) * 88)}`;
  return <>
    <section className="co-mod co-eq"><Tornillos /><header><h1>{t("Metas", "Goals")}</h1><span className="co-tipos" role="group" aria-label={t("Qué se mide", "What to measure")}>{m.tipos.map((x) => <button key={x.k} type="button" className="co-tecla" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}><i aria-hidden="true" />{x.nombre}</button>)}</span></header>
      <div className="co-lcd co-curva" aria-hidden="true"><svg viewBox="0 0 1200 100" preserveAspectRatio="none" key={`${m.year}${m.tipo}`}><path d={`${curva("va")}V100H0Z`} className="co-relleno-c" />{!m.gastos && <path d={curva("meta")} className="co-meta-c" />}<path d={curva("va")} className="co-va-c" /></svg></div>
      <div className="co-bandas" data-gastos={m.gastos || undefined} data-baja={!sube || undefined}>{m.meses.map((x) => <Banda key={x.mes} {...{ x, m, tope, estudio }} />)}</div>
    </section>
    <aside className="co-mod co-maestra co-anual"><Tornillos />
      <div className="co-ano"><button type="button" className="co-tecla" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft size={18} /></button><h2 data-testid="meta-year">{m.year}</h2><button type="button" className="co-tecla" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight size={18} /></button></div>
      <div className="co-lcd"><span>{m.gastos ? t("Gastado", "Spent") : t("Vendido", "Sold")}</span><Cifron valor={m.va} formato={redondo} />{!m.gastos && <span>{m.falta > 0 && m.anual > 0 ? t(`Faltan ${redondo(m.falta)}`, `${redondo(m.falta)} left`) : m.anual > 0 ? t("Meta cumplida", "Goal reached") : ""}</span>}</div>
      {!m.gastos && <div className="co-dial"><Perilla naranja v={m.parte} n={41} tam={248} /><b>{Math.round(m.parte * 100)} %</b></div>}
      {!m.gastos && <p className="co-meta-ano">{t("Meta del año", "Yearly goal")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></p>}
      {m.gastos && <div className="co-vus"><Vumetro v={gasto(alto)} quieto={quieto} alto="mal"><small>{t("Mes más alto", "Highest month")}</small><b>{redondo(alto)}</b></Vumetro><Vumetro v={gasto(medio)} quieto={quieto} alto="mal"><small>{t("Promedio al mes", "Monthly average")}</small><b>{redondo(medio)}</b></Vumetro></div>}
    </aside></>;
}
function Banda({ x, m, tope, estudio }) {
  const { t, dinero, redondo } = estudio, [lleva, setLleva] = useState(null), espera = useRef(0), paso = pasoDe(tope), meta = lleva ?? x.meta, red = (v) => Math.min(tope, Math.max(0, Math.round(v / paso) * paso));
  const guarda = async (v) => { if (v > 0 && v !== x.meta) await m.ponMes(x.mes, String(v)); setLleva(null); };
  const a = useArrastre({ soloTapa: true, media: 15, fijo: m.gastos, alMover: (p) => setLleva(red(p * tope)), alSoltar: (p) => (p === null ? setLleva(null) : guarda(red(p * tope))) });
  useEffect(() => () => clearTimeout(espera.current), []);
  const tecla = (ev) => { const d = { ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[ev.key]; if (!d) return; ev.preventDefault(); const v = Math.max(paso, red(meta + d * paso)); setLleva(v); clearTimeout(espera.current); espera.current = setTimeout(() => guarda(v), 900); };
  return <div className="co-banda b-angosta" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--i": x.mes, "--m": meta / tope }}>
    <strong>{x.va > 0 ? redondo(x.va) : ""}</strong>
    <div className="co-via" {...a} onKeyDown={tecla} {...(m.gastos ? {} : { role: "slider", tabIndex: 0, "aria-orientation": "vertical", "aria-label": t(`Meta de ${x.nombre}`, `${x.nombre} goal`), "aria-valuemin": 0, "aria-valuemax": tope, "aria-valuenow": meta, "aria-valuetext": dinero(meta) })}><span className="co-ranura" /><Medidor v={x.va / tope} />{!m.gastos && <span className="co-tapa" data-tapa="">{lleva !== null && <em>{redondo(meta)}</em>}</span>}</div>
    <b>{x.nombre.slice(0, 3)}</b>{!m.gastos && <Cifra valor={x.meta} vacio={t("Meta", "Goal")} al={(v) => m.ponMes(x.mes, v)} estudio={{ ...estudio, dinero: redondo }} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}
  </div>;
}

/** El frente de las páginas de siempre: en Ajustes, los selectores; en las demás, su aparato. */
export function Lateral({ vista, nombre, secciones, estudio }) {
  const { t } = estudio, carrete = (x) => <g className="co-carrete" style={{ transformOrigin: `${x}px 70px` }}><circle cx={x} cy="70" r="46" /><circle cx={x} cy="70" r="13" className="co-buje" />{[0, 120, 240].map((a) => <circle key={a} cx={x + Math.sin((a * Math.PI) / 180) * 28} cy={70 - Math.cos((a * Math.PI) / 180) * 28} r="10" className="co-hueco-c" />)}</g>;
  return <aside className="co-mod co-lateral"><Tornillos /><h1>{nombre}</h1>
    {vista === "ajustes" && <div className="co-selectores" role="tablist" aria-orientation="vertical">{secciones.lista.map((s, i) => <button key={s.id} type="button" role="tab" className="co-tecla" aria-selected={secciones.activa === s.id} onClick={() => secciones.elegir(s.id)} data-testid={`pestana-${s.id}`} style={{ "--i": i }}><i aria-hidden="true" />{s.titulo}</button>)}</div>}
    {vista === "datos" && <svg viewBox="0 0 220 176" className="co-cinta-m" aria-hidden="true">{carrete(58)}{carrete(162)}<path d="M28 106L52 158H168L192 106" /><rect x="84" y="146" width="52" height="24" rx="3" /></svg>}
    {vista === "apariencia" && <div className="co-tres" aria-hidden="true"><Perilla v={0.3} n={17} tam={92} /><Perilla naranja v={0.72} n={17} tam={92} /><Perilla v={0.55} n={17} tam={92} /></div>}
    {vista === "actualizaciones" && <div className="co-dial" aria-hidden="true"><Perilla naranja v={1} n={41} tam={190} vuelta /></div>}
    {vista !== "ajustes" && <div className="co-rejas" aria-hidden="true" />}
    {vista === "ajustes" && !secciones.lista.length && <span className="co-espera">{t("Abriendo", "Opening")}</span>}
  </aside>;
}
