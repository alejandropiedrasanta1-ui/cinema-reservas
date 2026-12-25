// Comandas: el pase de una cocina. Cada evento es una tira de papel térmico colgada de un riel; cobrar la imprime más larga.
import "./comandas.css";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { Marca } from "../Marco";
import { useFicha } from "../base/useFicha";
import { useLista, useMetas } from "../base/listas";
import { Acciones, Asignar, Buscador, Campo, Cifra, Comprobantes, EquipoFicha, Filtros, Guardar, IrA, Lugares, Mensaje, Nueva, SinFicha, useMenu, useSocios } from "../base/piezas";
import Agenda from "./Rieles";
import { Codigo, Colgada, cuando, Cuenta, Impresora, Pinza, R, useCortina } from "./papel";

const suma = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7), corta = (f) => f.split("-").reverse().slice(0, 2).join("/");

export default function Comandas({ estudio, vista, id, ir, abrir, nueva, pagina, secciones }) {
  const { t, quieto, lista } = estudio, menu = useMenu(estudio), v = useCortina({ vista, id, pagina, quieto }), nombre = (x) => menu.find((m) => m.id === (x === "ficha" ? "lista" : x))?.nombre || "", letrero = (vista === "ficha" && lista.find((e) => e.id === id)?.cliente) || nombre(vista);
  return (
    <div className="cm" data-testid="if-comandas">
      <header className="cm-pase"><Marca className="cm-marca" />
        <nav aria-label={t("Pantallas", "Screens")}>{menu.map((m) => <IrA key={m.id} m={m} vista={vista} ir={ir} className={m.principal ? "cm-tarja" : "cm-tarja cm-chica"} />)}</nav>
        <Nueva nueva={nueva} estudio={estudio} className="cm-nueva" /></header>
      <main className="cm-pared" key={v.vista === "ficha" ? v.id : v.vista} data-vista={v.vista}>
        {v.vista === "agenda" && <Agenda {...{ estudio, abrir, nueva }} />}
        {v.vista === "lista" && <Pincho {...{ estudio, abrir }} />}
        {v.vista === "ficha" && <Gigante {...{ id: v.id, estudio, ir }} />}
        {v.vista === "equipo" && <Turno {...{ estudio, abrir }} />}
        {v.vista === "metas" && <Rollo {...{ estudio }} />}
        {v.pagina && <div className="cm-hojas">
          {v.vista === "ajustes" && secciones.lista.length > 0 ? <div className="cm-lenguetas" role="tablist" aria-orientation="vertical"><h1>{nombre(v.vista)}</h1>{secciones.lista.map((s, i) => <button key={s.id} type="button" role="tab" aria-selected={secciones.activa === s.id} onClick={() => secciones.elegir(s.id)} data-testid={`pestana-${s.id}`} style={{ "--i": i }}>{s.titulo}</button>)}</div>
            : <Colgada quieto={quieto} fuerza={14} className="cm-rotulo"><div className="cm-papel"><h1>{nombre(v.vista)}</h1><Codigo v={1} /></div></Colgada>}
          <div className="cm-pagina">{v.pagina}</div></div>}
      </main>
      {v.fase && <div className="cm-cortina" data-fase={v.fase} aria-hidden="true"><div className="cm-papel"><b style={{ "--c": letrero.length }}>{letrero}</b><Codigo v={1} /></div></div>}
    </div>
  );
}

function Pincho({ estudio, abrir }) {
  const l = useLista(estudio), [n, setN] = useState(40), { t, dias, dinero, redondo } = estudio, r = l.resultados, falta = r.reduce((s, e) => s + (e.estado === "Cancelado" ? 0 : e.falta), 0);
  return <div className="cm-pincho">
    <aside><h1>{t("Reservas", "Bookings")}</h1><Buscador l={l} estudio={estudio} /><Filtros l={l} estudio={estudio} /><div className="cm-suma"><b>{r.length}</b><R n={t("Falta", "Left")}>{redondo(falta)}</R></div></aside>
    <div className="cm-pila"><span className="cm-aguja" aria-hidden="true" />
      {r.slice(0, n).map((e, i) => { const k = suma(e.id); return <button key={e.id} type="button" className="cm-servida" data-pasado={e.pasado || undefined} onClick={() => abrir(e.id)} data-testid={`fila-${e.id}`} style={{ "--i": Math.min(i, 14), "--x": `${(k % 23) - 11}px`, "--g": `${((k % 11) - 5) * .09}deg`, "--n": Math.min(n, r.length) }}
        aria-label={`${e.cliente}, ${e.tipoNombre}, ${e.fecha ? `${dias[e.semana]} ${e.fecha.split("-").reverse().join("/")}` : t("sin fecha", "no date")} ${e.hora}, ${cuando(e, t)}, ${e.estado === "Cancelado" ? t("cancelada", "cancelled") : e.falta > 0 ? t(`falta ${dinero(e.falta)}`, `${dinero(e.falta)} left`) : t("pagada", "paid")}`}>
        <span className="cm-papel"><u /><b>{e.fecha ? e.dia : "?"}</b><span className="cm-dos">{e.fecha ? dias[e.semana].slice(0, 3) : ""}<br />{e.fecha ? corta(e.fecha).slice(3) + "/" + e.fecha.slice(2, 4) : t("sin fecha", "no date")}</span><strong>{e.cliente}<small>{[e.tipoNombre, e.lugar].filter(Boolean).join(", ")}</small></strong><span className="cm-dos">{cuando(e, t)}<br />{e.hora}</span><Codigo v={e.parte} />
          <em data-pagado={e.falta <= 0 || undefined}>{e.estado === "Cancelado" ? t("Cancelada", "Cancelled") : e.falta > 0 ? dinero(e.falta) : t("Pagado", "Paid")}</em></span></button>; })}
      {!r.length && <p className="cm-nada">{t("Nada con ese filtro", "Nothing matches")}</p>}
      {r.length > n && <button type="button" className="cm-tecla" onClick={() => setN((x) => x + 40)}>{t(`Ver más (${r.length - n})`, `See more (${r.length - n})`)}</button>}
      <span className="cm-base" aria-hidden="true" /></div></div>;
}

function Gigante({ id, estudio, ir }) {
  const f = useFicha(id, estudio), { t, quieto, dinero, dias, meses } = estudio, e = f.e, C = (k) => <Campo key={k} f={f} k={k} estudio={estudio} />;
  if (!e) return <SinFicha f={f} estudio={estudio} ir={ir} className="cm-nada" />;
  return <div className="cm-ficha" data-testid="ficha">
    <div className="cm-mesa"><button type="button" onClick={() => ir("lista")} aria-label={t("Volver", "Back")} data-testid="ficha-volver"><ChevronLeft /></button><Acciones f={f} estudio={estudio} /><Mensaje f={f} estudio={estudio} /><Guardar f={f} estudio={estudio} /></div>
    <article className="cm-gigante"><Pinza /><Pinza /><div className="cm-papel"><header className="cm-tope"><span>{e.tipoNombre}</span><em>{cuando(e, t)}</em></header>
      <div className="cm-fecha"><b>{e.fecha ? e.dia : "?"}</b><span>{e.fecha ? <>{dias[e.semana]}<br />{meses[+e.fecha.slice(5, 7) - 1].toLowerCase()}<br />{e.fecha.slice(0, 4)}</> : t("Sin fecha", "No date")}</span></div>
      <h1 className="cm-oculto">{e.cliente}</h1>{["client_name", "event_date", "event_time", "venue", "guests_count", "package_type", "client_phone", "client_email", "notes"].map(C)}</div></article>
    <section className="cm-lado"><Impresora estudio={estudio} e={e}><header className="cm-tope"><span>{t("Cuenta", "Bill")}</span></header><Cuenta e={e} estudio={estudio}><R n={t("Equipo", "Team")}>{dinero(f.costoEquipo)}</R><R n={t("Te queda", "You keep")}>{dinero(f.queda)}</R></Cuenta></Impresora><Colgada quieto={quieto} i={3} fuerza={12}><div className="cm-papel"><h2>{t("Comprobantes", "Receipts")}</h2><Comprobantes f={f} estudio={estudio} /></div></Colgada></section>
    <section className="cm-lado"><Colgada quieto={quieto} i={1} fuerza={12}><div className="cm-papel"><h2>{t("Equipo", "Team")}</h2><EquipoFicha f={f} estudio={estudio} /></div></Colgada><Colgada quieto={quieto} i={2} fuerza={12}><div className="cm-papel"><h2>{t("Lugares", "Places")}</h2><Lugares f={f} estudio={estudio} /></div></Colgada></section>
  </div>;
}

function Turno({ estudio, abrir }) {
  const { t, equipo, debeEquipo, dinero, pagarEquipo, todos, quieto } = estudio, s = useSocios(estudio), [ver, setVer] = useState(null), caben = Math.max(4, Math.min(14, Math.round((window.innerHeight - 590) / 42)));
  return <div className="cm-turno"><div className="cm-cab"><h1>{t("Equipo", "Team")}</h1><button type="button" onClick={s.nuevo} data-testid="socio-nuevo">{t("Agregar a alguien", "Add someone")}</button>{debeEquipo > 0 && <button type="button" onClick={() => pagarEquipo()} data-testid="pagar-todos">{t("Pagar a todos", "Pay everyone")}</button>}<p><span>{t("Debes", "You owe")}</span><b>{dinero(debeEquipo)}</b></p></div>
    <div className="cm-gente">{equipo.map((p, i) => { const suyos = todos.filter((e) => e.equipo.some((q) => q.id === p.id)).sort((a, b) => a.pasado - b.pasado || a.fecha.localeCompare(b.fecha)), abierto = ver === p.id; return <div key={p.id} className="cm-tramo"><Colgada quieto={quieto} i={i} fuerza={22} data-testid={`socio-${p.id}`}><div className="cm-papel">
      <header>{p.foto ? <img src={p.foto} alt="" /> : <b aria-hidden="true">{p.nombre.slice(0, 1)}</b>}<h3>{p.nombre}<small>{p.rol}</small></h3><button type="button" onClick={() => s.editar(p.id)} aria-label={t(`Editar a ${p.nombre}`, `Edit ${p.nombre}`)} data-testid={`socio-editar-${p.id}`}><Pencil size={16} /></button><button type="button" onClick={() => s.borrar(p.id)} aria-label={t(`Eliminar a ${p.nombre}`, `Delete ${p.nombre}`)} data-testid={`socio-borrar-${p.id}`}><Trash2 size={16} /></button></header>
      <ul>{suyos.slice(0, abierto ? 40 : caben).map((e) => { const q = e.equipo.find((x) => x.id === p.id); return <li key={e.id}><button type="button" onClick={() => abrir(e.id)}>{corta(e.fecha)} {e.cliente}</button><button type="button" aria-pressed={q.pagado} onClick={() => estudio.alternarPago(e.id, p.id)}>{q.pagado ? t("Pagado", "Paid") : dinero(q.pago)}</button></li>; })}</ul>
      {suyos.length > caben && <button type="button" className="cm-mas" onClick={() => setVer(abierto ? null : p.id)} aria-expanded={abierto} data-testid={`socio-eventos-${p.id}`}>{abierto ? t("Menos", "Less") : t(`${suyos.length} eventos`, `${suyos.length} events`)}</button>}
      <R n={t("Le pagaste", "You paid")}>{dinero(p.pagado)}</R><p className="cm-debe"><span>{t("Le debes", "You owe")}</span><b>{dinero(p.debe)}</b></p>
      <footer>{p.debe > 0 && <button type="button" className="cm-paga" onClick={() => pagarEquipo(p.id)} data-testid={`pagar-${p.id}`}>{t("Pagar", "Pay")}</button>}<Asignar estudio={estudio} socio={p} /></footer>{p.debe <= 0 && p.pagado > 0 && <span className="cm-sello" aria-hidden="true">{t("Pagado", "Paid")}</span>}</div></Colgada></div>; })}</div>
    {!equipo.length && <button type="button" className="cm-tecla" onClick={s.nuevo}>{t("Agrega a tu equipo", "Add your team")}</button>}{s.formulario}</div>;
}

function Rollo({ estudio }) {
  const m = useMetas(estudio), { t, redondo } = estudio;
  return <div className="cm-metas"><article className="cm-gigante"><Pinza /><Pinza /><div className="cm-papel" key={`${m.year}${m.tipo}`}>
    <div className="cm-ano"><button type="button" onClick={() => m.setYear(m.year - 1)} aria-label={t("Año anterior", "Previous year")} data-testid="meta-ant"><ChevronLeft /></button><h1 data-testid="meta-year">{m.year}</h1><button type="button" onClick={() => m.setYear(m.year + 1)} aria-label={t("Año siguiente", "Next year")} data-testid="meta-sig"><ChevronRight /></button><span className="b-alcance">{m.tipos.map((x) => <button key={x.k} type="button" aria-pressed={m.tipo === x.k} onClick={() => m.setTipo(x.k)} data-testid={`meta-tipo-${x.k}`}>{x.nombre}</button>)}</span></div>
    <strong className="cm-va" style={{ "--c": redondo(m.va).length }}>{redondo(m.va)}</strong>
    {!m.gastos && <div className="cm-anual"><R n={t("Meta del año", "Yearly goal")}><Cifra valor={m.anual} al={m.ponAnual} estudio={estudio} nombre={t("la meta del año", "the yearly goal")} testid="meta-anual" /></R><R n={t("Falta", "Left")}>{redondo(m.falta)}</R><R n={t("Va", "Done")}>{Math.round(m.parte * 100)} %</R></div>}<Codigo v={m.gastos ? 1 : Math.min(1, m.parte)} /></div></article>
    <div className="cm-rollo" key={`r${m.year}${m.tipo}`}><div className="cm-tira-ano">{m.meses.map((x) => <div key={x.mes} className="b-angosta" data-llego={x.llego || undefined} data-actual={x.actual || undefined} style={{ "--v": m.gastos ? x.va / Math.max(1, ...m.meses.map((q) => q.va)) : Math.min(1, x.parte), "--i": x.mes, "--c": redondo(x.va).length }}><b>{x.nombre.slice(0, 3)}</b><span aria-hidden="true"><i /></span><strong>{redondo(x.va)}</strong>{!m.gastos && <Cifra valor={x.meta} vacio={t("Meta", "Goal")} al={(v) => m.ponMes(x.mes, v)} estudio={estudio} nombre={t(`la meta de ${x.nombre}`, `${x.nombre} goal`)} testid={`meta-${x.mes}`} />}</div>)}</div><span className="cm-cilindro" aria-hidden="true"><i /></span></div></div>;
}
