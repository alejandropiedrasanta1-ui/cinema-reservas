// Formas: un cartel geométrico que se mueve. Planos de color sin separaciones; cada evento es una composición hecha con sus datos.
import "./formas.css";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { Marca } from "../Marco";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Cobro, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import Cartel from "./Cartel";
import { Adorno, cuando, escala, Figura, Puntos, Signo, suma, Totem, useBarrido } from "./figuras";

const PESTANAS = ["M0 0H100A100 100 0 0 1 0 100Z", "M50 0L100 100H0Z", "M0 100A50 100 0 0 1 100 100Z", "M0 0H46V100H0ZM54 0H100V100H54Z", "M0 0H100V46H0ZM0 54H100V100H0Z", "M0 0L100 100H0Z", "M50 0L100 50L50 100L0 50Z", "M0 0A50 50 0 0 0 100 0ZM0 54H100V100H0Z", "M0 50A50 50 0 0 1 100 50ZM0 100A50 50 0 0 1 100 100Z"];

export default function Formas({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto, todos } = estudio, menu = useMenu(estudio), v = useBarrido({ vista, id, pagina, quieto }), nombre = menu.find((m) => m.id === v.vista)?.nombre, partes = { datos: t("Da tos", "Da ta"), apariencia: t("Apa rien cia", "Appe arance"), actualizaciones: t("Actua lizar", "Up date") }[v.vista]?.split(" ");
  // cada evento lleva siempre el mismo color, y dos seguidos nunca el mismo
  const orden = useMemo(() => new Map(todos.map((e, i) => [e.id, i])), [todos]), color = (e) => `fo-p${[0, 1, 4, 3, 6, 5][(orden.get(e.id) ?? suma(e.id)) % 6]}`;
  return (
    <div className="fo" data-testid="if-formas">
      <aside className="fo-nav"><Marca className="fo-marca" /><nav aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir}><Signo id={m.id} />{m.nombre}</IrA>)}</nav><Nueva nueva={nueva} estudio={estudio} className="fo-nueva"><Plus aria-hidden="true" />{t("Nueva", "New")}</Nueva></aside>
      <main className="fo-sala" key={v.vista === "ficha" ? v.id : v.vista} data-vista={v.vista}>
        {v.vista === "agenda" && <Cartel {...{ estudio, abrir, nueva, color }} />}
        {v.vista === "lista" && <Lista {...{ estudio, abrir, color }} />}
        {v.vista === "ficha" && <Ficha {...{ id: v.id, estudio, ir, color }} />}
        {v.vista === "equipo" && <Equipo {...{ estudio, abrir }} />}
        {v.vista === "metas" && <Metas {...{ estudio }} />}
        {v.vista === "ajustes" && <div className="fo-pestanas" role="tablist">{secciones.lista.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={secciones.activa === s.id} className={`fo-p${[1, 0, 3, 4, 6, 0, 1, 4, 3][i % 9]}`} onClick={() => secciones.elegir(s.id)} data-testid={`pestana-${s.id}`} style={{ "--i": i }}><svg viewBox="0 0 100 100" aria-hidden="true"><path d={PESTANAS[i % 9]} /><circle cx="50" cy="50" r="50" /></svg>{s.titulo}</button>)}</div>}
        {v.pagina && <div className="fo-marco">{partes && <div className={`fo-rotulo fo-p${{ datos: 1, apariencia: 3, actualizaciones: 6 }[v.vista]}`}><h1 aria-label={nombre} style={{ "--c": Math.max(...partes.map((x) => x.length)) }}>{partes.map((x) => <span key={x}>{x}</span>)}</h1><Adorno n={{ datos: 1, apariencia: 6, actualizaciones: 3 }[v.vista]} /></div>}<div className="fo-pagina">{v.pagina}</div></div>}
      </main>
      {v.fase && <div className="fo-barrido" data-fase={v.fase} aria-hidden="true">{Array.from({ length: 15 }, (_, i) => <i key={i} className={`fo-p${[1, 3, 0, 5, 4, 6, 4, 1, 3, 0, 5, 0, 6, 1, 3][i]}`} style={{ "--d": (i % 5) + Math.floor(i / 5) }} />)}</div>}
    </div>
  );
}

function Lista({ estudio, abrir, color }) {
  const l = useLista(estudio), [n, setN] = useState(40), { t, dias, meses, dinero } = estudio, r = l.resultados;
  return <div className="fo-lista"><header className="fo-p2"><h1>{t("Reservas", "Bookings")}</h1><b className="fo-cuantas" aria-hidden="true">{r.length}</b><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /></header>
    <div className="fo-filas" style={{ "--n": Math.min(n, r.length) }}>{r.slice(0, n).map((e, i) => <button key={e.id} type="button" className={`fo-fila ${color(e)}`} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} style={{ "--i": Math.min(i, 14) }}
      aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${e.fecha.split("-").reverse().join("/")}` : t("sin fecha", "no date")} ${e.hora}, ${cuando(e, t)}, ${e.estado === "Cancelado" ? t("cancelada", "cancelled") : e.falta > 0 ? t(`falta ${dinero(e.falta)}`, `${dinero(e.falta)} left`) : t("pagada", "paid")}`}>
      <Figura e={e} /><b>{e.fecha ? e.dia : "?"}</b><span>{e.fecha ? <>{dias[e.semana]}<br />{meses[+e.fecha.slice(5, 7) - 1].slice(0, 3).toLowerCase()} {e.fecha.slice(0, 4)}</> : t("Sin fecha", "No date")}</span><strong>{e.cliente}</strong><span>{e.tipoNombre}<br />{e.lugar}</span><span>{cuando(e, t)}<br />{e.hora}</span><em>{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : e.falta > 0 ? dinero(e.falta) : t("Pagado", "Paid")}</em></button>)}
      {!r.length && <p className="fo-nada fo-p4"><Adorno n={4} /><span>{t("Nada con ese filtro", "Nothing matches")}</span></p>}{r.length > n && <button type="button" className="fo-mas" onClick={() => setN((x) => x + 40)}>{t(`Ver más (${r.length - n})`, `See more (${r.length - n})`)}</button>}</div></div>;
}

function Ficha({ id, estudio, ir, color }) {
  const f = useFicha(id, estudio), { t, dinero, dias, meses } = estudio, e = f.e;
  if (!e) return <SinFicha f={f} estudio={estudio} ir={ir} className="fo-nada fo-p4" />;
  return <div className="fo-ficha" data-testid="ficha">
    <header className="fo-p2"><button type="button" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><div><p>{e.tipoNombre}, {cuando(e, t).toLowerCase()}</p><Campo f={f} k="client_name" estudio={estudio} conNombre={false} /></div><Guardar f={f} estudio={estudio} /></header>
    <section className={`fo-monumento ${color(e)}`} style={{ "--k": escala(e) }}><div className="fo-fijo"><div className="fo-lienzo"><Figura key={id} e={e} /></div><div className="fo-pie"><p className="fo-dia"><b>{e.fecha ? e.dia : "?"}</b><span>{e.fecha ? <>{dias[e.semana]}<br />{meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}</> : t("Sin fecha", "No date")}</span></p><Puntos n={e.invitados} />
      <p className="fo-dinero"><span>{e.falta > 0 ? t("Falta", "Left") : t("Pagado", "Paid")}<b style={{ "--c": dinero(e.falta || e.total).length }}>{dinero(e.falta > 0 ? e.falta : e.total)}</b></span></p><p className="fo-cuentas">{[[t("Total", "Total"), e.total], [t("Pagó", "Paid"), e.pagado], [t("Te queda", "You keep"), f.queda]].map(([n, x]) => <span key={n}>{n} <b>{dinero(x)}</b></span>)}</p></div><Cobro estudio={estudio} e={e} /></div></section>
    <section className="fo-datos fo-p2">{["event_date", "event_time", "guests_count", "package_type", "venue", "client_phone", "client_email", "notes"].map((k) => <Campo key={k} f={f} k={k} estudio={estudio} />)}</section>
    <div className="fo-teclas"><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /></div>
    <section className="fo-bloque fo-p4"><h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} /></section>
    <section className="fo-bloque fo-p0"><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></section>
    <section className="fo-bloque fo-p3"><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></section>
  </div>;
}

function Equipo({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, pagarEquipo, todos } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null), tope = Math.max(1, ...equipo.map((p) => p.debe));
  return <div className="fo-equipo"><header className="fo-p2"><h1>{t("Equipo", "Team")}</h1><p>{t("Debes", "You owe")}<b>{dinero(debeEquipo)}</b></p>{debeEquipo > 0 && <button type="button" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<button type="button" onClick={s.nuevo} data-testid="socio-nuevo">{t("Agregar a alguien", "Add someone")}</button></header>
    {equipo.length > 0 && <div className="fo-gente">{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)), abierto = ver === p.id; return <article key={p.id} className={`fo-p${[0, 1, 3, 4, 6, 5][i % 6]}`} data-testid={`socio-${p.id}`} style={{ "--i": i }}>
      <div className="fo-peana"><Totem p={p} tope={tope} /></div>
      <div className="fo-persona"><h2>{p.nombre}</h2><p>{p.rol}</p><p className="fo-dinero"><span>{p.debe > 0 ? t("Le debes", "You owe") : t("Al día", "All paid")}<b>{dinero(p.debe)}</b></span></p><p>{t(`${p.eventos} eventos, ${dinero(p.pagado)} pagados`, `${p.eventos} events, ${dinero(p.pagado)} paid`)}</p></div>
      {abierto && <ul>{suyos.slice(0, 40).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{e.fecha.split("-").reverse().slice(0, 2).join("/")} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>}
      <footer>{p.debe > 0 && <button type="button" className="fo-paga" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}{suyos.length > 0 && <button type="button" onClick={() => setVer(abierto ? null : p.id)} aria-expanded={abierto} data-testid={`socio-eventos-${p.id}`}>{t("Eventos", "Events")}</button>}<button type="button" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={17} /></button><button type="button" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={17} /></button><Asignar estudio={estudio} socio={p} /></footer></article>; })}</div>}
    {!equipo.length && <div className="fo-nada fo-p0"><Adorno n={2} /><button type="button" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button></div>}{s.formulario}</div>;
}

function Metas({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio, mayor = Math.max(1, ...m.meses.map((x) => x.va));
  return <div className="fo-metas"><header><div className="fo-ano fo-p5"><button type="button" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><h1 data-testid="meta-year">{m.year}</h1><button type="button" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button></div>
      <div className="fo-tipos">{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</div>
      <div className="fo-va fo-p1"><strong style={{ "--c": redondo(m.va).length }}>{redondo(m.va)}</strong>{m.gastos ? <p>{t("gastado este año", "spent this year")}</p> : <p>{t("de", "of")} <Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" />{m.falta > 0 && m.anual > 0 && <>, {t("faltan", "left:")} {redondo(m.falta)}</>}</p>}</div>
      <div className="fo-arco fo-p0" key={`${m.year}${m.tipo}`}><svg viewBox="0 0 200 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M50 100A50 50 0 0 1 150 100" pathLength="1" /><path d="M50 100A50 50 0 0 1 150 100" pathLength="1" style={{ "--v": m.gastos ? 0 : Math.min(1, m.parte) }} /></svg>{!m.gastos && <b>{Math.round(m.parte * 100)}%</b>}</div></header>
    <div className="fo-columnas" key={`c${m.year}${m.tipo}`}>{m.meses.map((x) => <div key={x.mes} className={`b-angosta fo-p${[4, 3, 6, 0, 1, 5][(x.mes - 1) % 6]}`} data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--v": m.gastos ? x.va / mayor : Math.min(1, x.parte), "--i": x.mes, "--c": redondo(x.va).length }}>
      <span className="fo-pila" aria-hidden="true"><i /></span><b>{x.nombre.slice(0, 3)}</b><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} vacio={t("Meta", "Goal")} al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</div>)}</div></div>;
}
