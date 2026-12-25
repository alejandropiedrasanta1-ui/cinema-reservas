// Lado izquierdo del equipo: cuánto le debes a cada quien y de qué eventos.
import { useEffect, useRef, useState } from "react";
import { Cifra, fechaCorta, flechas, talla } from "./piezas";

export default function PanelEquipo({ estudio, gente, elegido, elegir, verEvento, ir, animar }) {
  const { t, dinero, debeEquipo, pagarEquipo, todos } = estudio;
  const [paga, setPaga] = useState(""), ocupado = useRef(false), caja = useRef(null);
  useEffect(() => { caja.current?.querySelector("[data-abierto]")?.scrollIntoView({ block: "nearest" }); }, [elegido]);
  const pagar = async (id) => { if (ocupado.current) return; ocupado.current = true; setPaga(id || "todos"); await pagarEquipo(id); ocupado.current = false; setPaga(""); };
  const admin = <button type="button" className="lente-btn lente-btn2" data-testid="lente-admin-equipo" onClick={() => ir("/socios?clasico=1")}>{t("Administrar equipo", "Manage team")}</button>;
  if (!gente.length) {
    const h = t("Aún no tienes equipo", "You have no team yet");
    return <><h1 className="lente-titulo" style={{ "--t": talla(h, 88, 90) }}>{h}</h1><p className="lente-datos">{t("Agrega a quienes trabajan contigo para asignarlos a tus eventos y llevar lo que les pagas.", "Add the people who work with you to assign them to events and track what you pay them.")}</p><div className="lente-cobro"><button type="button" className="lente-btn" onClick={() => ir("/socios?clasico=1")}>{t("Agregar a mi equipo", "Add my team")}</button></div></>;
  }
  const pendientes = elegido ? todos.filter((e) => e.equipo.some((p) => p.id === elegido && !p.pagado && p.pago > 0)) : [];
  return (
    <>
      <h1 className="lente-titulo" style={{ "--t": 72 }}><Cifra de="equipo" valor={debeEquipo} formato={(n) => (n > 0 ? t(`Les debes ${dinero(n)}`, `You owe ${dinero(n)}`) : t("Todos al día", "All settled"))} animar={animar} /></h1>
      <ul className="lente-socios" data-pocos={gente.length < 6 || undefined} data-aldia={debeEquipo > 0 ? undefined : "1"} ref={caja} onKeyDown={flechas}>
        {gente.map((s) => (
          <li key={s.id} data-abierto={s.id === elegido || undefined}>
            <div className="lente-socio">
              <button type="button" className="lente-socio-quien" data-fila aria-expanded={s.id === elegido} title={`${s.nombre}${s.rol ? `, ${s.rol}` : ""}`} onClick={() => elegir(s.id === elegido ? "" : s.id)}><span><b>{s.nombre}</b><i>{s.rol}</i></span></button>
              <Cifra de={s.id} valor={s.debe} formato={(n) => (n > 0 ? dinero(n) : t("Al día", "Settled"))} animar={animar} className="lente-socio-debe" />
              <button type="button" className="lente-socio-pagar" disabled={!!paga} aria-busy={paga === s.id} data-nada={s.debe > 0 ? undefined : "1"} aria-hidden={s.debe > 0 ? undefined : true} tabIndex={s.debe > 0 ? undefined : -1} aria-label={t(`Pagar a ${s.nombre}`, `Pay ${s.nombre}`)} data-testid={`lente-pagar-${s.id}`} onClick={() => pagar(s.id)}>{t("Pagar", "Pay")}</button>
            </div>
            {s.id === elegido && (
              <div className="lente-socio-mas">
                {pendientes.slice(0, 4).map((e) => <button type="button" key={e.id} title={e.cliente} onClick={() => verEvento(e)}><span>{e.cliente}</span><span>{fechaCorta(e.fecha, estudio)}</span><span>{dinero(e.equipo.filter((p) => p.id === s.id && !p.pagado).reduce((x, p) => x + p.pago, 0))}</span></button>)}
                <p>{pendientes.length > 4 ? t(`y ${pendientes.length - 4} eventos más por pagar`, `and ${pendientes.length - 4} more unpaid events`) : pendientes.length ? "" : t(`${s.eventosMes} ${s.eventosMes === 1 ? "evento" : "eventos"} este mes, ${s.eventos} en total`, `${s.eventosMes} events this month, ${s.eventos} in total`)}</p>
              </div>
            )}
          </li>
        ))}
      </ul>
      <div className="lente-cobro lente-cobro-pie">
        {debeEquipo > 0 && <button type="button" className="lente-btn" disabled={!!paga} aria-busy={paga === "todos"} data-testid="lente-pagar-todos" onClick={() => pagar(null)}>{t("Pagar a todos", "Pay everyone")}</button>}
        {admin}
      </div>
    </>
  );
}
