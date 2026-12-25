// Inspector: cuentas de lo que muestra el monitor (un evento, el mes o la meta) y registro de pagos
import { useEffect, useRef, useState } from "react";
import { montoValido, sinMovimiento, tono, useNumero } from "./util";

const Linea = ({ nombre, children }) => <div className="sala-lin"><span>{nombre}</span><b data-largo={String(children).length > 12 || undefined} title={children}>{children}</b></div>;
const Medidor = ({ parte, mas = 0, color }) => <div className="sala-medidor" style={{ "--c": color }}><i style={{ transform: `scaleX(${parte})` }} />{mas > 0 && <i className="sala-previo" style={{ left: `${parte * 100}%`, width: `${Math.min(1 - parte, mas) * 100}%` }} />}</div>;

export default function Inspector(props) {
  const { estudio, vista, elegido } = props;
  if (estudio.cargando) return <section className="sala-insp" />;
  return <section className="sala-insp" aria-label={estudio.t("Cuentas", "Figures")}>{vista === "metas" ? <DeMeta {...props} /> : elegido ? <DeEvento key={elegido.id} {...props} e={elegido} /> : <DeMes {...props} />}</section>;
}

function DeEvento({ estudio, e, abrir }) {
  const { t, dinero } = estudio, quieto = sinMovimiento(estudio);
  const [texto, setTexto] = useState(""), [mal, setMal] = useState(""), [guardando, setGuardando] = useState(false);
  const ocupado = useRef(false), vivo = useRef(true), ficha = useRef(null);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  const total = useNumero(e.total, e.id, quieto), pagado = useNumero(e.pagado, e.id, quieto), falta = useNumero(e.falta, e.id, quieto);
  const monto = montoValido(texto), sobra = Math.round((e.pagado - e.total) * 100) / 100;
  const pagar = async (ev) => {
    ev.preventDefault();
    if (ocupado.current) return;
    if (Number.isNaN(monto)) return setMal(t("Escribe cuánto te pagaron, por ejemplo 3,000", "Enter how much you were paid, for example 3,000"));
    if (monto > e.falta + 0.005) return setMal(t(`Solo faltan ${dinero(e.falta)}`, `Only ${dinero(e.falta)} left`));
    ocupado.current = true; setGuardando(true);
    const hecho = await estudio.cobrar(e.id, monto);
    ocupado.current = false;
    if (!vivo.current) return;
    setGuardando(false);
    if (!hecho) return setMal(t("No se guardó. Vuelve a intentarlo.", "Not saved. Please try again."));      // sin servidor la app no muestra avisos rojos
    setTexto(""); if (monto >= e.falta - 0.005) ficha.current?.focus();                                      // el campo se va: el foco no se pierde
  };
  return (
    <>
      <div className="sala-insp-titulo"><h2 title={e.cliente}>{e.cliente}</h2><button type="button" ref={ficha} data-testid="ver-ficha" onClick={() => abrir(e.id)}>{t("Ver ficha", "Open booking")}</button></div>
      <Linea nombre={t("Total", "Total")}>{dinero(total)}</Linea>
      <Linea nombre={t("Cobrado", "Collected")}>{dinero(pagado)}</Linea>
      <Linea nombre={sobra > 0 && e.total > 0 ? t("Cobrado de más", "Overpaid") : t("Por cobrar", "To collect")}>{dinero(sobra > 0 && e.total > 0 ? sobra : falta)}</Linea>
      <Medidor parte={e.total > 0 ? e.parte : 0} mas={e.total > 0 && monto > 0 ? monto / e.total : 0} color={tono(e.color)} />
      {e.falta > 0 ? (
        <form className="sala-campo" onSubmit={pagar} noValidate>
          <label data-mal={!!mal || undefined}><span aria-hidden="true">{estudio.simbolo}</span>
            <input data-testid="cobro-monto" inputMode="decimal" autoComplete="off" placeholder="0" aria-label={t(`Pago de ${e.cliente}`, `Payment from ${e.cliente}`)} aria-invalid={!!mal} aria-describedby={mal ? "sala-mal" : undefined} value={texto} maxLength={20}
              onChange={(ev) => { setTexto(ev.target.value); setMal(""); }} onKeyDown={(ev) => { if (ev.key === "Escape") { setTexto(""); setMal(""); ev.currentTarget.blur(); } }} />
            {!texto && <button type="button" data-testid="cobro-todo" title={dinero(e.falta)} onClick={(ev) => { setTexto(String(e.falta)); ev.currentTarget.parentElement.querySelector("input").focus(); }}>{t("Todo", "All")}</button>}
          </label>
          <button type="submit" data-testid="cobro-ok" disabled={guardando}>{guardando ? t("Guardando…", "Saving…") : t("Registrar pago", "Record payment")}</button>
          {mal && <p id="sala-mal" role="alert">{mal}</p>}
        </form>
      ) : <p className="sala-nota">{e.total > 0 ? t("Este evento ya está pagado.", "This event is fully paid.") : t("Todavía no tiene precio. Ponlo en su ficha.", "No price yet. Set it in the booking.")}</p>}
    </>
  );
}

function DeMes({ estudio }) {
  const { t, dinero, resumen: r, mes } = estudio, clave = `${mes.year}-${mes.month}`, quieto = sinMovimiento(estudio);
  const total = useNumero(r.total, clave, quieto), cobrado = useNumero(r.cobrado, clave, quieto), falta = useNumero(r.falta, clave, quieto);
  return (
    <>
      <div className="sala-insp-titulo"><h2>{estudio.nombreMes}{estudio.esMesActual ? "" : ` ${mes.year}`}</h2></div>
      <Linea nombre={t("Total", "Total")}>{dinero(total)}</Linea>
      <Linea nombre={t("Cobrado", "Collected")}>{dinero(cobrado)}</Linea>
      <Linea nombre={t("Por cobrar", "To collect")}>{dinero(falta)}</Linea>
      <Medidor parte={r.total > 0 ? r.cobrado / r.total : 0} color="var(--txt)" />
    </>
  );
}

function DeMeta({ estudio, ir }) {
  const { t, dinero, metas, mes } = estudio, m = metas.meses[mes.month], resta = Math.round((m.meta - m.venta) * 100) / 100;
  return (
    <>
      <div className="sala-insp-titulo"><h2>{estudio.nombreMes} {mes.year}</h2><button type="button" data-testid="cambiar-metas" onClick={() => ir("/metas?clasico=1")}>{metas.hay ? t("Cambiar metas", "Change goals") : t("Poner metas", "Set goals")}</button></div>
      <Linea nombre={t("Vendido", "Sold")}>{dinero(m.venta)}</Linea>
      {m.meta > 0 ? <><Linea nombre={t("Meta del mes", "Monthly goal")}>{dinero(m.meta)}</Linea>
        <Linea nombre={resta > 0 ? t("Falta", "To go") : t("Arriba de la meta", "Above goal")}>{dinero(Math.abs(resta))}</Linea>
        <Medidor parte={Math.min(1, m.venta / m.meta)} color={m.llego ? "var(--verde)" : "var(--naranja)"} /></>
        : <p className="sala-nota sala-tarde">{metas.hay ? t("Este mes no tiene meta.", "This month has no goal.") : t("Todavía no has puesto metas. Ponlas y aquí verás cuánto te falta cada mes.", "You have not set any goals yet. Set them to see how far each month is.")}</p>}
      <p className="sala-nota sala-anual">{metas.anual > 0 ? t(`En ${mes.year} llevas ${estudio.redondo(metas.venta)} de ${estudio.redondo(metas.anual)}.`, `In ${mes.year}: ${estudio.redondo(metas.venta)} of ${estudio.redondo(metas.anual)}.`) : t(`En ${mes.year} llevas ${estudio.redondo(metas.venta)}.`, `In ${mes.year}: ${estudio.redondo(metas.venta)}.`)}</p>
    </>
  );
}
