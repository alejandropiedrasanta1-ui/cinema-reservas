// Piezas que van dentro de las capas de la línea de tiempo. Cada una se coloca con --d (días desde la
// base) y --w (parte del día); el ancho en píxeles lo pone la hoja de estilo con --z.
import { memo, useMemo } from "react";
import { inicioMes, partes, tipoDe, tono } from "./util";

export const Fondo = memo(function Fondo({ a, b, base, hoyN }) {
  const findes = []; for (let d = a + ((5 - partes(a).s + 7) % 7) - 7; d < b; d += 7) findes.push(d);
  return <div className="sala-fondo">{findes.map((d) => <i key={d} className="sala-finde" style={{ "--d": d - base }} />)}<i className="sala-hoy" style={{ "--d": hoyN - base }} /></div>;
});

export const Dias = memo(function Dias({ a, b, base, hoyN, dias, meses }) {
  const dd = [];
  for (let d = a; d < b; d++) { const p = partes(d); dd.push({ d, n: p.d, s: dias[p.s].slice(0, 2).toLowerCase(), mes: p.d === 1 ? meses[p.m].slice(0, 3).toLowerCase() : "" }); }
  return dd.map((x) => <span key={x.d} className="sala-dd" data-hoy={x.d === hoyN || undefined} data-mes={!!x.mes || undefined} style={{ "--d": x.d - base }}><em>{x.s} </em>{x.n}{x.mes && ` ${x.mes}`}</span>);
});

/** Nombres de los meses y sus rayas: se ven de lejos */
export const Meses = memo(function Meses({ a, b, base, meses }) {
  const mm = [];
  for (let { y, m } = partes(a), n = inicioMes(y, m); n < b; n = inicioMes(y, ++m)) { const p = partes(n); mm.push({ n, t: p.m ? meses[p.m] : `${meses[0]} ${p.y}` }); }
  return mm.map((x) => <span key={x.n} className="sala-mm" style={{ "--d": x.n - base }}>{x.t}</span>);
});

const enRango = (todos, datos, a, b) => todos.filter((e) => { const d = datos.sitio.get(e.id).d; return d >= a && d < b; });

const Clip = memo(function Clip({ e, s, base, sel, sobre, t }) {
  const tipo = tipoDe(e, t);
  return (
    <button type="button" tabIndex={-1} className="sala-clip" data-id={e.id} data-k={s.k > 2 ? "3" : s.k} data-sel={sel || undefined} data-sobre={sobre || undefined} title={[e.cliente, e.hora, tipo].filter(Boolean).join(", ")} style={{ "--d": s.d - base + s.i / s.k, "--w": 1 / s.k, "--c": tono(e.color) }}>
      <i style={{ transform: `scaleX(${1 - e.parte})` }} /><span>{e.cliente}</span><small>{[e.hora, tipo].filter(Boolean).join(", ")}</small>
    </button>
  );
});
export const PistaEventos = memo(function PistaEventos({ todos, datos, base, a, b, elegido, sobre, t }) {
  const lista = useMemo(() => enRango(todos, datos, a, b), [todos, datos, a, b]);
  return <div className="sala-pista-eventos">{lista.map((e) => <Clip key={e.id} e={e} s={datos.sitio.get(e.id)} base={base} sel={elegido === e.id} sobre={sobre === e.id} t={t} />)}</div>;
});

export const PistaPersona = memo(function PistaPersona({ socio, i, todos, datos, base, a, b, elegido, recien, espera, t, dinero, redondo, enEquipo }) {
  const lista = useMemo(() => enRango(todos, datos, a, b).filter((e) => e.equipo.some((p) => p.id === socio)), [todos, datos, a, b, socio]);
  const s = espera && datos.sitio.get(espera);
  return (
    <div className="sala-pista" style={{ "--i": i }}>
      {lista.map((e) => {
        const d = datos.sitio.get(e.id), p = e.equipo.find((x) => x.id === socio), debe = enEquipo && !p.pagado && p.pago > 0;
        return (
          <button key={e.id} type="button" tabIndex={-1} className="sala-parte" data-id={e.id} data-sel={elegido === e.id || undefined} data-k={d.k > 2 ? "3" : d.k} data-debe={debe || undefined} data-nuevo={recien === `${e.id}:${socio}` || undefined}
            title={enEquipo ? `${e.cliente}, ${dinero(p.pago)}, ${p.pagado ? t("pagado", "paid") : t("por pagar", "to pay")}` : [e.cliente, e.hora].filter(Boolean).join(", ")} style={{ "--d": d.d - base + d.i / d.k, "--w": 1 / d.k, "--c": tono(e.color) }}>
            <span>{enEquipo ? redondo(p.pago) : e.hora || e.cliente}</span>
          </button>
        );
      })}
      {s && !lista.some((e) => e.id === espera) && <i className="sala-hueco" style={{ "--d": s.d - base + s.i / s.k, "--w": 1 / s.k }} />}
    </div>
  );
});

/** Nombre de cada pista. En la agenda se arrastra hasta un evento; en equipo dice cuánto se le debe. */
export const Cabezas = memo(function Cabezas({ gente, cortos, estudio, vista, pagando, pagar, toma, ir }) {
  const { t } = estudio;
  if (!gente.length) return (
    <div className="sala-cabezas">{!estudio.cargando && <div className="sala-singente"><p>{t("Todavía no tienes equipo", "You have no team yet")}</p><button type="button" onClick={() => ir("/socios?clasico=1")}>{t("Agregar equipo", "Add team")}</button></div>}</div>
  );
  return (
    <div className="sala-cabezas">
      {gente.map((s) => (
        <div key={s.id} className="sala-cab" data-testid={`pista-${s.id}`} title={[s.nombre, s.rol, t("Arrastra su nombre hasta un evento para agregarlo", "Drag the name onto an event to add them")].filter(Boolean).join(". ")} onPointerDown={(e) => toma(s, e)}>
          {vista === "equipo" ? <>
            {s.foto && <img src={s.foto} alt="" draggable={false} />}
            <div><b>{s.nombre}</b><small>{s.pendientes ? t(`${s.pendientes} ${s.pendientes === 1 ? "evento" : "eventos"} por pagar`, `${s.pendientes} unpaid ${s.pendientes === 1 ? "event" : "events"}`) : s.rol}</small></div>
            {s.debe > 0 ? <><strong>{estudio.dinero(s.debe)}</strong><button type="button" data-testid={`pagar-${s.id}`} aria-label={t(`Pagar a ${s.nombre}`, `Pay ${s.nombre}`)} disabled={!!pagando} onClick={() => pagar(s.id)}>{pagando === s.id ? t("Pagando…", "Paying…") : t("Pagar", "Pay")}</button></> : <em>{s.pagado > 0 ? t("Al día", "Paid up") : t("Sin pagos", "No payments")}</em>}
          </> : <><b>{cortos.get(s.id)}</b><small>{s.rol}</small></>}
        </div>
      ))}
    </div>
  );
});
