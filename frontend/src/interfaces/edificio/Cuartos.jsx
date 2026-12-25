// Puertas adentro: el departamento en corte (ficha), la recepción (equipo), la obra (metas) y la cabina del ascensor (páginas).
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import Numero from "@/components/motion/Numero";
import { useFicha } from "../base/useFicha";
import { useMetas } from "../base/listas";
import { Acciones, Asignar, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Guardar, Lugares, Mensaje, SinFicha, useSocios } from "../base/piezas";
import { Escena, Fuegos } from "./Dibujos";
import { cuando, estadoDe, iniciales } from "./textos";

const Vela = ({ on }) => <svg className="ed-vela" viewBox="0 0 24 44" data-on={on || undefined} aria-hidden="true"><path d="M12 2c5 6 5 10 0 13-5-3-5-7 0-13z" className="ed-llama" /><path d="M12 13v5M8 18h8v18H8z" /><path d="M2 36h20v5H2z" className="ed-plato" /></svg>;

export function Departamento({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, dinero, dias, meses, quieto } = estudio, e = f.e;
  // al quedar pagada: fuegos por la ventana del salón
  const [fiesta, setFiesta] = useState(false), antes = useRef(null), falta = e?.falta;
  useEffect(() => { const a = antes.current; antes.current = falta; if (quieto || !(a > 0) || falta !== 0) return undefined; setFiesta(true); const x = setTimeout(() => setFiesta(false), 2600); return () => clearTimeout(x); }, [falta, quieto]);
  if (!e) return <SinFicha f={f} estudio={estudio} ir={ir} className="ed-nada" />;
  const Cuarto = (clase, titulo, dentro) => <section className={`ed-cuarto ${clase}`}><span className="ed-lampara" aria-hidden="true" /><h2>{titulo}</h2>{dentro}</section>;
  return <div className="ed-corte" data-testid="ficha" data-estado={estadoDe(e)}>
    <header className="ed-dintel"><button type="button" className="ed-boton" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft size={22} /></button><b className="ed-numero" aria-hidden="true">{e.dia || "·"}</b><div><h1>{e.cliente}</h1><p>{e.tipoNombre}{e.fecha && `, ${dias[e.semana]} ${e.dia} ${t("de ", "")}${meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}`}, {cuando(e, t).toLowerCase()}</p></div><Guardar f={f} estudio={estudio} className="ed-boton ed-guardar" /></header>
    {Cuarto("ed-vestibulo", t("Datos", "Details"), <div className="ed-campos">{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</div>)}
    {Cuarto("ed-salon", t("Pago", "Payment"), <>
      <div className="ed-ventanal"><div className="ed-luz"><Escena tipo={e.tipo} /><i className="ed-persiana" style={{ "--v": e.parte }} /></div>{fiesta && <Fuegos />}</div>
      <div className="ed-pago"><small>{e.falta > 0 ? t("Debe", "Owes") : t("Pagado", "Paid")}</small><strong><Numero value={e.falta > 0 ? e.falta : e.total} format={dinero} /></strong><p>{dinero(e.pagado)} {t("de", "of")} {dinero(e.total)}</p><p>{t("Te queda", "You keep")} <b>{dinero(f.queda)}</b></p></div>
      <Cobro estudio={estudio} e={e} /></>)}
    <div className="ed-pasillo"><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /></div>
    {Cuarto("ed-comedor", t("Equipo", "Team"), <EquipoFicha f={f} estudio={estudio} persona={(p, bot) => <><Vela on={p.pagado} /><span className="ed-quien"><b>{p.nombre}</b><small>{p.rol}</small></span><span className="b-dinero">{dinero(p.pago)}</span>{bot}</>} />)}
    {Cuarto("ed-oscuro", t("Comprobantes", "Receipts"), <Comprobantes f={f} estudio={estudio} />)}
    {Cuarto("ed-plano", t("Lugares", "Places"), <Lugares f={f} estudio={estudio} />)}
  </div>;
}

/** Cada persona tiene su casillero: la llave dice sus eventos y el sobre, lo que le debes. */
export function Recepcion({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, redondo, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null);
  return <div className="ed-recepcion">
    <div className="ed-casilleros">{equipo.map((p, i) => { const suyos = ver === p.id ? todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)) : [];
      return <article key={p.id} className="ed-casillero" data-testid={`socio-${p.id}`} data-debe={p.debe > 0 || undefined} style={{ "--i": Math.min(i, 9) }}>
        <header><h2>{p.nombre}</h2><small>{p.rol}</small></header>
        {ver === p.id ? <ul>{suyos.slice(0, 30).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}><b>{e.fecha.slice(8, 10)}/{e.fecha.slice(5, 7)}</b> {e.cliente}</button><button type="button" className="b-pagar" aria-pressed={q.pagado} data-pagado={q.pagado || undefined} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>
          : <div className="ed-nicho"><div className="ed-llave"><svg viewBox="0 0 60 130" aria-hidden="true"><path d="M30 0v14" className="ed-gancho" /><circle cx="30" cy="30" r="15" /><circle cx="30" cy="30" r="7" className="ed-ojo" /><path d="M26 44h8v52h-8zM34 74h12v7H34zM34 86h9v7h-9z" /></svg><span>{p.foto ? <img src={p.foto} alt="" /> : <b aria-hidden="true">{iniciales(p.nombre)}</b>}{p.eventos} {p.eventos === 1 ? t("evento", "event") : t("eventos", "events")}</span></div>
            {p.debe > 0 ? <div className="ed-sobre"><i aria-hidden="true" /><small>{t("Le debes", "You owe")}</small><strong><Numero value={p.debe} format={redondo} /></strong></div> : <p className="ed-vacio">{t("Al día", "All paid")}</p>}</div>}
        <p className="ed-pagado">{redondo(p.pagado)} {t("pagados", "paid")}</p>
        <footer>{p.debe > 0 && <button type="button" className="ed-boton ed-lleno" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}{p.eventos > 0 && <button type="button" className="ed-boton" onClick={() => setVer(ver === p.id ? null : p.id)} aria-expanded={ver === p.id} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}<span><button type="button" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={16} /></button><button type="button" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={16} /></button></span><Asignar estudio={estudio} socio={p} /></footer>
      </article>; })}{!equipo.length && <button type="button" className="ed-nada" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button>}</div>
    <div className="ed-mostrador"><h1>{t("Equipo", "Team")}</h1><svg viewBox="0 0 90 56" className="ed-campana" aria-hidden="true"><path d="M41 6h8v8h-8zM12 44a33 32 0 0 1 66 0zM4 46h82v8H4z" /></svg><p>{debeEquipo > 0 ? <>{t("Debes", "You owe")} <strong><Numero value={debeEquipo} format={dinero} /></strong></> : t("Todos al día", "Everyone is paid")}</p>{debeEquipo > 0 && <button type="button" className="ed-boton ed-lleno" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" className="ed-boton" onClick={s.nuevo} data-testid="socio-nuevo">{t("Agregar a alguien", "Add someone")}</button></div>
    {s.formulario}</div>;
}

/** Metas: un rascacielos en obra. Cada piso es un mes; lo construido es lo vendido contra su meta. */
export function Obra({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio, mayor = Math.max(1, ...m.meses.map((x) => x.va)), e2 = { ...estudio, dinero: redondo };
  return <>
    <aside className="ed-cartel"><h1>{t("Metas", "Goals")}</h1>
      <div className="ed-ano"><button type="button" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><h2 data-testid="meta-year">{m.year}</h2><button type="button" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button></div>
      <div className="ed-tipos" role="group" aria-label={t("Qué se mide", "What to measure")}>{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</div>
      <div className="ed-total"><small>{m.gastos ? t("Gastado", "Spent") : t(`Construido al ${Math.round(m.parte * 100)} %`, `${Math.round(m.parte * 100)}% built`)}</small><strong><Numero value={m.va} format={redondo} /></strong>
        {!m.gastos && <><p>{t("Meta del año", "Yearly goal")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></p>{m.anual > 0 && <p>{m.falta > 0 ? t(`Faltan ${redondo(m.falta)}`, `${redondo(m.falta)} left`) : t("Meta cumplida", "Goal reached")}</p>}</>}</div>
    </aside>
    <div className="ed-obra" key={`${m.year}${m.tipo}`}>
      <div className="ed-cumbre"><svg className="ed-grua" viewBox="0 0 700 150" aria-hidden="true"><g className="ed-pluma"><path d="M470 26H60M470 44H60M60 26v18M470 26L446 44 422 26 398 44 374 26 350 44 326 26 302 44 278 26 254 44 230 26 206 44 182 26 158 44 134 26 110 44 86 26 62 44M470 26h120v18H470M470 26L486 4 60 26M486 4L590 26" /><path d="M556 44h34v22h-34z" className="ed-peso" /><g className="ed-gancho-g"><path d="M160 44v52M148 96h24v12h-24z" /><path d="M118 108h84v12h-84z" className="ed-viga" /></g></g><path d="M474 44v106M498 44v106M474 60l24 18-24 18 24 18-24 18 24 18M474 44h24" /></svg>{!m.gastos && <p aria-hidden="true"><span>{m.tipo === "ventas" ? t("Vendido", "Sold") : t("Ganado", "Earned")}</span><span>{t("Meta", "Goal")}</span></p>}</div>
      {m.meses.slice().reverse().map((x) => <div key={x.mes} className="ed-planta" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--i": x.mes, "--v": Math.min(1, m.gastos ? x.va / mayor : x.parte) }}>
        <b>{x.nombre}</b><span className="ed-muro" aria-hidden="true"><i /></span><span className="ed-cifras b-angosta"><strong>{x.va > 0 ? redondo(x.va) : ""}</strong>{!m.gastos && <Cifra valor={x.meta} vacio={t("Meta", "Goal")} al={(v) => m.ponMes(x.mes, v)} estudio={e2} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</span></div>)}
    </div></>;
}

const PORTAL = {
  datos: <><circle cx="110" cy="130" r="92" className="a" /><circle cx="110" cy="130" r="76" className="b" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={110 + Math.sin(i * 0.5236) * 84} cy={130 - Math.cos(i * 0.5236) * 84} r="4" className="c" />)}<g className="ed-rueda"><circle cx="110" cy="130" r="40" className="l" /><path d="M110 78v104M65 104l90 52M65 156l90-52" className="l" /><circle cx="110" cy="130" r="12" className="c" /></g></>,
  apariencia: <><path d="M30 20h140v44H30zM170 34h18v44h-72v22" className="l" /><g className="ed-brocha"><path d="M30 20h140v44H30z" className="c" /></g><path d="M106 100h20v74h-20z" className="a" /><path d="M40 196h60v52H40zM120 196h60v52h-60z" className="a" /><path d="M40 196h60v12q-10 16-18 0-9 20-20 0-10 14-22 0zM120 196h60v12q-9 18-20 0-8 14-18 0-10 18-22 0z" className="c" /></>,
  actualizaciones: <><path d="M20 10h180v240H20z" className="b" /><path d="M110 10v90M94 10v90M126 10v90" className="l" /><g className="ed-montacargas"><path d="M44 100h132v104H44z" className="a" /><path d="M44 100l132 104M176 100L44 204M44 100h132v104H44z" className="l" /><circle cx="110" cy="152" r="26" className="c" /><path d="M110 138v26M99 154l11 11 11-11" className="n" /></g></>,
};
/** La cabina: en Ajustes, su botonera; en las otras páginas, lo que hay en ese piso. */
export function Cabina({ vista, nombre, secciones, pagina, quieto, estudio }) {
  const { t } = estudio, l = secciones.lista, k = l.findIndex((s) => s.id === secciones.activa), rollo = useRef(null);
  useEffect(() => { if (rollo.current) rollo.current.scrollTop = 0; }, [secciones.activa]);
  return <>
    <aside className="ed-botonera"><h1>{nombre}</h1>
      {vista === "ajustes" ? <><div className="ed-visor" aria-hidden="true"><b key={k}>{k + 1 || ""}</b></div><div className="ed-pisos" role="tablist" aria-orientation="vertical" aria-label={t("Secciones", "Sections")}>{l.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={secciones.activa === s.id} onClick={() => secciones.elegir(s.id)} data-testid={`pestana-${s.id}`} style={{ "--i": i }}><b aria-hidden="true">{i + 1}</b><span>{s.titulo}</span></button>)}</div></>
        : <svg viewBox="0 0 220 260" className="ed-adorno" aria-hidden="true">{PORTAL[vista]}</svg>}
    </aside>
    <div className="ed-cabina"><div className="ed-rollo" ref={rollo}>{pagina}</div>{vista === "ajustes" && !quieto && k >= 0 && <i className="ed-porton" key={secciones.activa} aria-hidden="true" />}</div>
  </>;
}
