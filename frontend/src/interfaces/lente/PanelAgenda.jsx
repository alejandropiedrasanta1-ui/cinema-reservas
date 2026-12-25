// Lado izquierdo de la agenda: el evento que está en foco (o el día libre) y la lista del mes.
import { useEffect, useRef, useState } from "react";
import { UserPlus } from "lucide-react";
import { diaSemana } from "../useEstudio";
import { Cifra, cuando, fechaCorta, fechaLarga, flechas, frase, lista, talla, useDesplegable } from "./piezas";

const Titulo = ({ children, max, alto }) => <h1 className="lente-titulo" title={children} style={{ "--t": talla(children, max, alto) }}>{children}</h1>;

function Cobro({ e, estudio, ficha }) {
  const { t, cobrar, simbolo, dinero } = estudio;
  const [monto, setMonto] = useState(""), [guarda, setGuarda] = useState(false);
  const ocupado = useRef(false), campo = useRef(null);
  const envia = async (ev) => {
    ev.preventDefault(); if (ocupado.current) return;
    ocupado.current = true; setGuarda(true);
    const ok = await cobrar(e.id, monto);
    ocupado.current = false; setGuarda(false);
    if (ok) setMonto(""); else campo.current?.focus();
  };
  return (
    <form className="lente-cobro" onSubmit={envia} noValidate>
      <label className="lente-campo">
        <span>{simbolo}</span>
        <input ref={campo} data-testid="cobro-monto" inputMode="decimal" autoComplete="off" placeholder={t("Monto", "Amount")} aria-label={t(`Cuánto te pagó ${e.cliente}`, `How much ${e.cliente} paid`)} value={monto} onChange={(x) => setMonto(x.target.value)} />
        <button type="button" title={t(`Poner ${dinero(e.falta)}`, `Fill in ${dinero(e.falta)}`)} onClick={() => { setMonto(String(e.falta)); campo.current.focus(); }}>{t("Todo", "All")}</button>
      </label>
      <button type="submit" className="lente-btn" data-testid="cobro-ok" disabled={guarda} aria-busy={guarda}>{guarda ? t("Guardando", "Saving") : t("Registrar pago", "Record payment")}</button>
      {ficha}
    </form>
  );
}

function Equipo({ e, estudio, cortos }) {
  const { t, es, equipo, asignar } = estudio;
  const [abierto, setAbierto, caja] = useDesplegable(), [guarda, setGuarda] = useState(false), ocupado = useRef(false);
  const libres = equipo.filter((s) => !e.equipo.some((p) => p.id === s.id)), nombres = e.equipo.map((p) => cortos.get(p.id) || p.nombre);
  const pon = async (id) => { if (ocupado.current) return; ocupado.current = true; setGuarda(true); setAbierto(false); await asignar(e.id, id); ocupado.current = false; setGuarda(false); caja.current?.querySelector("button")?.focus(); };
  const uno = nombres.length === 1, verbo = e.pasado ? t(uno ? "Fue" : "Fueron", "Crew was") : t(uno ? "Va" : "Van", "Crew:");
  return (
    <div className="lente-van">
      <p title={e.equipo.map((p) => p.nombre).join(", ")}>{nombres.length ? `${verbo} ${lista(nombres, es)}` : t("Nadie asignado todavía", "Nobody assigned yet")}</p>
      {libres.length > 0 && (
        <span className="lente-asigna" ref={caja}>
          <button type="button" className="lente-liga" aria-haspopup="true" aria-expanded={abierto} disabled={guarda} data-testid="lente-asignar" onClick={() => setAbierto((v) => !v)}><UserPlus aria-hidden="true" />{t("Asignar", "Assign")}</button>
          {abierto && <span className="lente-gente" onKeyDown={flechas}>{libres.map((s) => <button type="button" key={s.id} data-fila title={s.nombre} onClick={() => pon(s.id)}><b>{s.nombre}</b><i>{s.rol}</i></button>)}</span>}
        </span>
      )}
    </div>
  );
}

export function Salto({ e, estudio, enfocar, antes }) {
  const { t } = estudio;
  if (!e) return <span />;
  return (
    <button type="button" className="lente-salto" data-testid={antes ? "lente-anterior" : "lente-siguiente"} title={`${e.cliente}, ${fechaLarga(e.fecha, estudio)}`} onClick={() => enfocar(e.fecha, e.id)}>
      <span>{antes ? t("Evento anterior", "Previous event") : t("Evento siguiente", "Next event")}, {fechaCorta(e.fecha, estudio)}</span><b>{e.cliente}</b>
    </button>
  );
}

export function PanelEvento({ estudio, dia, e, delDia, delMes, enfocar, abrir, nueva, cortos, animar, antes, despues }) {
  const { t, dinero } = estudio;
  if (!e) {
    const nada = !estudio.todos.length, libre = !delMes;
    return (
      <>
        <Titulo alto={90}>{nada ? t("Tu agenda está vacía", "Your schedule is empty") : dia === estudio.hoy ? t("Hoy no hay eventos", "No events today") : t("No hay eventos", "No events")}</Titulo>
        <p className="lente-datos"><span>{frase(fechaLarga(dia, estudio))}</span>{(nada || libre) && <span>{nada ? t("Crea tu primera reserva y quedará marcada en el anillo.", "Create your first booking and it will be marked on the ring.") : t("Todo el mes está libre.", "The whole month is free.")}</span>}</p>
        <div className="lente-cobro"><button type="button" className="lente-btn" data-testid="lente-nueva-dia" onClick={() => nueva(dia)}>{t("Nueva reserva para este día", "New booking for this day")}</button></div>
        <footer className="lente-pie"><Salto e={antes} estudio={estudio} enfocar={enfocar} antes /><Salto e={despues} estudio={estudio} enfocar={enfocar} /></footer>
      </>
    );
  }
  const de = e.id, sobra = Math.round((e.pagado - e.total) * 100) / 100, ultima = [e.invitados > 0 && t(`${e.invitados} ${e.invitados === 1 ? "invitado" : "invitados"}`, `${e.invitados} ${e.invitados === 1 ? "guest" : "guests"}`), cuando(e.dias, t)].filter(Boolean).join(", ");
  const ficha = (primero) => <button type="button" className={primero ? "lente-btn" : "lente-btn lente-btn2"} data-testid="lente-ficha" onClick={() => abrir(e.id)}>{t("Ver ficha", "Details")}</button>;
  return (
    <>
      {delDia.length > 1 && (
        <div className="lente-mismo" role="group" aria-label={t("Eventos de este día", "Events on this day")}>
          {delDia.map((x) => <button type="button" key={x.id} aria-pressed={x.id === e.id} title={x.cliente} aria-label={`${x.hora} ${x.cliente}`.trim()} onClick={() => enfocar(dia, x.id)}>{x.hora || x.cliente}</button>)}
        </div>
      )}
      <Titulo alto={delDia.length > 1 ? 150 : 190}>{e.cliente}</Titulo>
      <p className="lente-datos">
        <span>{`${e.tipoNombre}, ${fechaLarga(e.fecha, estudio)}${e.hora ? t(` a las ${e.hora}`, ` at ${e.hora}`) : t(", sin hora", ", no time set")}`}</span>
        <span className="lente-corta" title={e.lugar}>{e.lugar || t("Sin lugar todavía", "No venue yet")}</span>
        <span>{frase(ultima)}</span>
      </p>
      <div className="lente-cifras">
        <div><b><Cifra de={de} valor={e.pagado} formato={dinero} animar={animar} /></b>{t("cobrado", "collected")}</div>
        {e.total > 0 ? <div><b><Cifra de={de} valor={sobra > 0 ? sobra : e.falta} formato={(n) => (n > 0 ? dinero(n) : t("Nada", "Nothing"))} animar={animar} /></b>{sobra > 0 ? t("pagado de más", "overpaid") : t("por cobrar", "left to collect")}</div>
          : <div><b>{t("Sin precio", "No price")}</b>{t("ponlo en la ficha", "set it in the booking")}</div>}
      </div>
      {e.falta > 0 ? <Cobro key={e.id} e={e} estudio={estudio} ficha={ficha(false)} /> : <div className="lente-cobro">{ficha(true)}{e.total > 0 && <span className="lente-nota">{t("Pagado por completo", "Paid in full")}</span>}</div>}
      <Equipo key={`eq${e.id}`} e={e} estudio={estudio} cortos={cortos} />
      <footer className="lente-pie"><Salto e={antes} estudio={estudio} enfocar={enfocar} antes /><Salto e={despues} estudio={estudio} enfocar={enfocar} /></footer>
    </>
  );
}

export function PanelLista({ estudio, eventos, mes, actual, enfocar, cerrar }) {
  const { t, redondo, dias } = estudio, caja = useRef(null);
  const falta = eventos.reduce((s, e) => s + e.falta, 0);
  useEffect(() => { caja.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" }); }, [actual]);
  return (
    <>
      <Titulo max={66} alto={70}>{t(`${eventos.length} ${eventos.length === 1 ? "evento" : "eventos"} en ${mes.toLowerCase()}`, `${eventos.length} ${eventos.length === 1 ? "event" : "events"} in ${mes}`)}</Titulo>
      <p className="lente-datos">{falta > 0 ? t(`Faltan ${redondo(falta)} por cobrar`, `${redondo(falta)} left to collect`) : t("Todo cobrado", "Everything collected")}</p>
      <ul className="lente-lista" ref={caja} onKeyDown={flechas} data-testid="lente-lista">
        {eventos.map((e) => (
          <li key={e.id}>
            <button type="button" data-fila aria-current={e.id === actual || undefined} title={e.cliente} onClick={() => { enfocar(e.fecha, e.id); cerrar(); }}>
              <span className="lente-lista-dia"><b>{e.dia}</b>{dias[diaSemana(e.fecha)].slice(0, 3)}</span>
              <span className="lente-lista-que"><b>{e.cliente}</b>{[e.tipoNombre, e.hora].filter(Boolean).join(", ")}</span>
              <span className="lente-lista-falta">{e.falta > 0 ? redondo(e.falta) : e.total > 0 ? t("Pagado", "Paid") : t("Sin precio", "No price")}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
