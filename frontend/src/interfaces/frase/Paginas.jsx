// Lo que la app contesta: cada página es una o dos frases grandes, el detalle en letra chica y, si hace falta, una lista.
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { alzar, aLas, cuando, diaMes, ejemplos, elEventoDe, elTipo, enLetras, fechaCorta, frase, junta, mesAnio, nexo } from "./decir";
import { suma } from "./entender";
import { useCharla } from "./charla";
import { Boton, Cuenta, Dinero, Estado, FilasEventos, Liga, Luz } from "./piezas";

/** Una página de texto; «largo» achica la letra cuando los nombres no caben a lo grande. */
const Parte = ({ largo = 0, children }) => <div className="frase-parte" data-letra={largo > 120 ? 2 : largo > 74 ? 1 : 0}>{children}</div>;
const Acciones = ({ children }) => <div className="frase-acciones">{children}</div>;
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const suman = (l, k) => Math.round(l.reduce((s, e) => s + e[k], 0) * 100) / 100;
/** Pone comas y «y» entre elementos: Marcela, Iván y Rocío. nombres: para saber si toca «e». */
const Lista = ({ de, nombres, es }) => de.map((x, i) => <Fragment key={x.key}>{i === 0 ? "" : i === de.length - 1 ? nexo(nombres[i], es) : ", "}{x}</Fragment>);

// ── un evento, contado ──
function Cuentas({ e }) {
  const { estudio: { t, dinero }, hace } = useCharla();
  const ver = { onClick: () => hace.abrir(e.id), title: t("Abrir la reserva", "Open the booking") };
  if (!e.total) return <p>{t("Todavía no tiene precio", "It has no price yet")}{e.pagado > 0 && <>{t(" y ya te dieron ", " and they already gave you ")}<Dinero key={e.id} v={e.pagado} c="di" n={3} {...ver} /></>}. <Liga onClick={ver.onClick}>{t("Ponerle precio", "Set a price")}</Liga></p>;
  if (e.pagado > e.total) return <p>{t("Te pagaron ", "They paid you ")}<Dinero key={e.id} v={e.pagado} c="di" n={3} {...ver} />{t(`, ${dinero(e.pagado - e.total)} más que el total.`, `, ${dinero(e.pagado - e.total)} more than the total.`)}</p>;
  if (!e.falta) return <p>{t("Ya te pagaron los ", "They already paid you the full ")}<Dinero key={e.id} v={e.pagado} c="di" n={3} {...ver} />{t(" completos.", ".")}</p>;
  const falta = <Dinero key={e.id} v={e.falta} c="de" n={3} data-testid="frase-debe" onClick={() => hace.cobrar(e.id)} title={t("Anotar un pago", "Record a payment")} aria-label={t(`${dinero(e.falta)}. Anotar un pago`, `${dinero(e.falta)}. Record a payment`)} />;
  if (!e.pagado) return <p>{t("Te deben ", "They owe you ")}{falta}{t(" y todavía no te han pagado nada.", " and have not paid anything yet.")}</p>;
  return <p>{t("Te deben ", "They owe you ")}{falta}{t(" y ya te pagaron ", " and already paid you ")}<Dinero key={`p${e.id}`} v={e.pagado} c="di" n={4} {...ver} />.</p>;
}

/** Quién va, y a quién más se puede mandar. */
function Van({ e, abierto: ya }) {
  const { estudio: { t, es, equipo, todos }, hace, pila } = useCharla();
  const [abierto, setAbierto] = useState(!!ya);
  const van = e.equipo.slice(0, 9), otros = e.equipo.length - van.length, nombres = van.map((p) => pila.get(p.id) || p.nombre);
  if (otros) nombres.push(t(`otros ${otros}`, `${otros} more`));
  const faltan = useMemo(() => {
    const dentro = new Set(e.equipo.map((p) => p.id)), ocupados = new Set(todos.filter((x) => x.fecha === e.fecha && x.id !== e.id).flatMap((x) => x.equipo.map((p) => p.id)));
    return equipo.filter((s) => !dentro.has(s.id)).map((s) => ({ ...s, ocupado: ocupados.has(s.id) })).sort((a, b) => a.ocupado - b.ocupado || a.nombre.localeCompare(b.nombre));
  }, [e, equipo, todos]);
  const uno = nombres.length === 1, verbo = e.pasado ? (uno ? t("Fue ", "") : t("Fueron ", "")) : uno ? t("Va ", "") : t("Van ", "");
  const cola = es ? "" : e.pasado ? " went" : uno ? " is going" : " are going";
  return (
    <>
      {nombres.length ? <>{verbo}<Lista es={es} nombres={nombres} de={[...van.map((p, i) => (pila.has(p.id) ? <Liga key={p.id} title={p.nombre} onClick={() => hace.socio(p.id)}>{nombres[i]}</Liga> : <span key={p.id}>{nombres[i]}</span>)), ...(otros ? [<span key="otros">{nombres.at(-1)}</span>] : [])]} />{cola}. </>
        : equipo.length > 0 && (e.pasado ? t("No se anotó quién fue. ", "No one was assigned. ") : t("Todavía no va nadie. ", "No one is going yet. "))}
      {faltan.length > 0 && <button type="button" className="frase-mini" aria-expanded={abierto} data-testid="frase-agregar" onClick={() => setAbierto((v) => !v)}>{t("Agregar a alguien", "Add someone")}</button>}
      {abierto && faltan.length > 0 && (
        <span className="frase-gente" role="group" aria-label={t("Agregar al evento", "Add to the event")}>
          {faltan.map((s) => <Boton key={s.id} suave data-testid={`frase-asigna-${s.id}`} title={s.nombre} hace={() => hace.asignar(e.id, s.id)}>{pila.get(s.id)}{s.ocupado && <em>{t("con otro evento", "on another event")}</em>}</Boton>)}
        </span>
      )}
    </>
  );
}

function Titular({ e }) {
  const { estudio: { t, es, hoy }, hace } = useCharla();
  const c = alzar(cuando(e.fecha, hoy, es)), ver = { onClick: () => hace.abrir(e.id), title: t("Abrir la reserva", "Open the booking") };
  return (
    <p>{c.antes}<Luz c="fe" n={0} onClick={() => hace.dia(e.fecha)} title={t("Ver ese día", "See that day")}>{c.dato}</Luz>{e.pasado ? t(" tuviste ", " you had ") : t(" tienes ", " you have ")}{elEventoDe(e.tipo, es)}<Luz c="pe" n={1} data-testid="frase-evento" punto={!e.lugar} {...ver}>{e.cliente}</Luz>
      {e.lugar && <>{t(" en ", " at ")}<Luz c="lu" n={2} punto {...ver}>{e.lugar}</Luz></>}</p>
  );
}
const largoDe = (e) => e.cliente.length + e.lugar.length + (e.tipoNombre || "").length;

export function PaginaEvento({ e, nota, agregar }) {
  const { estudio: { t, es }, hace } = useCharla();
  const datos = [e.invitados > 0 && t(`${e.invitados} ${e.invitados === 1 ? "invitado" : "invitados"}`, `${e.invitados} ${e.invitados === 1 ? "guest" : "guests"}`), e.paquete && t(`paquete ${e.paquete}`, `${e.paquete} package`)].filter(Boolean);
  return (
    <Parte largo={largoDe(e)}>
      {nota && <p className="frase-nota">{nota}</p>}
      <Titular e={e} />
      <Cuentas e={e} />
      <div className="frase-chico">{e.hora && `${t(e.pasado ? "Fue " : "Empieza ", e.pasado ? "It was " : "It starts ")}${aLas(e.hora, es)}. `.replace(".. ", ". ")}<Van e={e} abierto={agregar} />{datos.length > 0 && ` ${mayus(junta(datos, es))}.`}</div>
      <Acciones>
        <Boton hace={() => hace.abrir(e.id)}>{t("Abrir la reserva", "Open the booking")}</Boton>
        {e.falta > 0 && <Boton suave hace={() => hace.cobrar(e.id)}>{t("Anotar un pago", "Record a payment")}</Boton>}
        <Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton>
      </Acciones>
    </Parte>
  );
}

// ── inicio ──
const nombraCorto = (e, es) => (["Boda", "Quinceañera"].includes(e.tipo) ? elEventoDe(e.tipo, es) : "");
export function Inicio({ nota }) {
  const { estudio, hace } = useCharla(), { t, es, hoy, todos, proximo: e, debeEquipo, dinero } = estudio;
  const { mismos, luego, atrasados } = useMemo(() => {
    const vienen = e ? todos.filter((x) => x.fecha > e.fecha && x.estado !== "Completado") : [];
    return { mismos: e ? todos.filter((x) => x.fecha === e.fecha && x.estado !== "Completado") : [], luego: vienen.slice(0, 2), atrasados: todos.filter((x) => x.pasado && x.falta > 0) };
  }, [todos, e]);
  const deudas = (
    <>
      {debeEquipo > 0 && <>{t("A tu equipo le debes ", "You owe your team ")}<Dinero v={debeEquipo} c="de" n={6} onClick={() => hace.ir("equipo")} title={t("Ver a quién", "See who")} />. </>}
      {atrasados.length === 1 && <><Liga onClick={() => hace.evento(atrasados[0].id)}>{atrasados[0].cliente}</Liga>{t(` quedó debiendo ${dinero(atrasados[0].falta)}. `, ` still owes ${dinero(atrasados[0].falta)}. `)}</>}
      {atrasados.length > 1 && <Liga onClick={hace.deben}>{t(`${atrasados.length} eventos pasados deben ${dinero(suman(atrasados, "falta"))}.`, `${atrasados.length} past events owe ${dinero(suman(atrasados, "falta"))}.`)}</Liga>}
    </>
  );
  if (!e) return todos.length ? (
    <Parte>
      {nota && <p className="frase-nota">{nota}</p>}
      <p>{t("No tienes nada agendado de aquí en adelante.", "You have nothing scheduled from here on.")}</p>
      <div className="frase-chico">{t("Lo último fue ", "The last one was ")}{elEventoDe(todos.at(-1).tipo, es)}<Liga onClick={() => hace.evento(todos.at(-1).id)}>{todos.at(-1).cliente}</Liga>, {frase(cuando(todos.at(-1).fecha, hoy, es))}. {deudas}</div>
      <Acciones><Boton hace={() => hace.nueva("")}>{t("Hacer una reserva", "Make a booking")}</Boton></Acciones>
    </Parte>
  ) : <Vacio nota={nota} />;
  const c = alzar(cuando(e.fecha, hoy, es)), falta = suman(mismos, "falta");
  return (
    <Parte largo={largoDe(e)}>
      {nota && <p className="frase-nota">{nota}</p>}
      {mismos.length === 1 ? <><Titular e={e} /><Cuentas e={e} /></> : (
        <>
          <p>{c.antes}<Luz c="fe" onClick={() => hace.dia(e.fecha)} title={t("Ver ese día", "See that day")}>{c.dato}</Luz>{t(` tienes ${enLetras(mismos.length, es)} eventos. El primero es `, ` you have ${enLetras(mismos.length, es)} events. The first one is `)}{elEventoDe(e.tipo, es)}<Luz c="pe" n={1} data-testid="frase-evento" onClick={() => hace.abrir(e.id)} title={t("Abrir la reserva", "Open the booking")}>{e.cliente}</Luz>{e.hora ? ` ${aLas(e.hora, es).replace(/\.$/, "")}` : ""}.</p>
          <p>{falta > 0 ? <>{t("Entre todos te deben ", "Together they owe you ")}<Dinero v={falta} c="de" n={3} onClick={() => hace.dia(e.fecha)} title={t("Ver ese día", "See that day")} />.</> : t("Ya te los pagaron todos.", "They are all paid.")}</p>
        </>
      )}
      <div className="frase-chico">
        {mismos.length === 1 && <><Van e={e} /> </>}
        {luego.length > 0 && <>{luego.length > 1 || luego[0].tipo === "Quinceañera" ? t("Después vienen ", "After that: ") : t("Después viene ", "After that: ")}<Lista es={es} nombres={luego.map((x) => nombraCorto(x, es) || x.cliente)} de={luego.map((x) => <span key={x.id}>{nombraCorto(x, es)}<Liga onClick={() => hace.evento(x.id)}>{x.cliente}</Liga> {frase(cuando(x.fecha, hoy, es, true))}</span>)} />. </>}
        {deudas}
      </div>
    </Parte>
  );
}

function Vacio({ nota }) {
  const { estudio, hace, tipos } = useCharla(), { t } = estudio;
  const l = ejemplos({ ...estudio, tipos }), e = l.at(-1);
  return (
    <Parte>
      {nota && <p className="frase-nota">{nota}</p>}
      <p>{t("Todavía no tienes reservas.", "You have no bookings yet.")}</p>
      <p>{t("Escribe abajo la primera, como si se la contaras a alguien.", "Type the first one below, as if you were telling someone.")}</p>
      <Ejemplos lista={[e]} />
      <Acciones><Boton suave hace={() => hace.nueva("")}>{t("Prefiero llenar el formulario", "I would rather fill in the form")}</Boton></Acciones>
    </Parte>
  );
}

const Ejemplos = ({ lista }) => {
  const { hace } = useCharla();
  return <ul className="frase-ejemplos">{lista.map((e) => <li key={e.txt}><button type="button" onClick={() => hace.ejemplo(e)}>{e.txt}</button></li>)}</ul>;
};
export function Ayuda({ nada }) {
  const { estudio, tipos } = useCharla(), { t } = estudio;
  const l = ejemplos({ ...estudio, tipos }), tres = [l.find((x) => x.que === "pago") || l.find((x) => x.que === "debo"), l.find((x) => x.que === "agenda"), l.find((x) => x.que === "reserva")].filter(Boolean);
  return (
    <Parte>
      <p>{nada ? t("No entendí eso.", "I did not get that.") : t("Escríbeme como hablas.", "Write to me the way you talk.")}</p>
      <div className="frase-chico">{t("Puedo anotar pagos, hacer reservas, decirte qué tienes un día o un mes, quién te debe, a quién le debes y cómo vas con tu meta. Prueba con una de estas:", "I can record payments, make bookings, tell you what you have on a day or month, who owes you, who you owe and how your goal is going. Try one of these:")}</div>
      <Ejemplos lista={tres} />
    </Parte>
  );
}

// ── días y meses ──
const Libres = ({ fecha }) => {
  const { estudio: { t, es, todos, equipo }, pila } = useCharla();
  const van = new Set(todos.filter((x) => x.fecha === fecha).flatMap((x) => x.equipo.map((p) => p.id))), l = equipo.filter((s) => !van.has(s.id)).map((s) => pila.get(s.id));
  if (!equipo.length) return null;
  if (!l.length) return t("Todo tu equipo está ocupado ese día. ", "Your whole team is busy that day. ");
  if (l.length === equipo.length && l.length > 3) return t("Todo tu equipo está libre. ", "Your whole team is free. ");
  const n = l.length > 6 ? [...l.slice(0, 5), t(`otros ${l.length - 5}`, `${l.length - 5} more`)] : l;
  return `${junta(n, es)} ${l.length === 1 ? t("está libre", "is free") : t("están libres", "are free")}. `;
};
const Proximo = () => {
  const { estudio: { t, es, hoy, proximo: e }, hace } = useCharla();
  return e && <>{t("Lo próximo es ", "Next up is ")}{elEventoDe(e.tipo, es)}<Liga onClick={() => hace.evento(e.id)}>{e.cliente}</Liga>, {frase(cuando(e.fecha, hoy, es))}. </>;
};

export function Dia({ fecha, nota }) {
  const { estudio: { t, es, hoy, todos }, hace } = useCharla();
  const l = useMemo(() => todos.filter((e) => e.fecha === fecha), [todos, fecha]), c = alzar(cuando(fecha, hoy, es)), falta = suman(l, "falta"), ido = fecha < hoy;
  if (l.length === 1) return <PaginaEvento e={l[0]} nota={nota} />;
  return (
    <Parte>
      {nota && <p className="frase-nota">{nota}</p>}
      <p>{c.antes}<Luz c="fe">{c.dato}</Luz>{l.length ? t(` ${ido ? "tuviste" : "tienes"} ${enLetras(l.length, es)} eventos.`, ` you ${ido ? "had" : "have"} ${enLetras(l.length, es)} events.`) : t(` no ${ido ? "tuviste" : "tienes"} nada.`, ` you ${ido ? "had" : "have"} nothing.`)}</p>
      <div className="frase-chico">{l.length ? (falta > 0 ? <>{t("Entre todos te deben ", "Together they owe you ")}<Cuenta v={falta} />. </> : t("Ya te los pagaron todos. ", "They are all paid. ")) : null}{!ido && <Libres fecha={fecha} />}{!l.length && !ido && <Proximo />}</div>
      {l.length > 0 && <FilasEventos lista={l} conFecha={false} />}
      <Acciones>
        {!ido && <Boton hace={() => hace.nueva(fecha)}>{t("Reservar ese día", "Book that day")}</Boton>}
        <Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton>
      </Acciones>
    </Parte>
  );
}

export function Rango({ rango: [a, b], nombre }) {
  const { estudio: { t, es, hoy, todos }, hace } = useCharla();
  const l = todos.filter((e) => e.fecha >= a && e.fecha <= b);
  const dicho = { finde: [a.slice(0, 10) <= suma(hoy, 6) ? "Este fin de semana" : "El próximo fin de semana", a <= suma(hoy, 6) ? "This weekend" : "Next weekend"], semana: ["Esta semana", "This week"], "semana proxima": ["La próxima semana", "Next week"], "semana pasada": ["La semana pasada", "Last week"] }[nombre];
  const ido = b < hoy;
  return (
    <Parte>
      <p>{l.length ? <><Luz c="fe">{t(...dicho)}</Luz>{t(` ${ido ? "tuviste" : "tienes"} ${l.length === 1 ? "un evento" : `${enLetras(l.length, es)} eventos`}.`, ` you ${ido ? "had" : "have"} ${l.length === 1 ? "one event" : `${enLetras(l.length, es)} events`}.`)}</> : <><Luz c="fe">{t(...dicho)}</Luz>{t(` no ${ido ? "tuviste" : "tienes"} nada.`, ` you ${ido ? "had" : "have"} nothing.`)}</>}</p>
      <div className="frase-chico">{t(`Del ${diaMes(a, hoy, es)} al ${diaMes(b, hoy, es)}. `, `From ${diaMes(a, hoy, es)} to ${diaMes(b, hoy, es)}. `)}{!l.length && !ido && <Proximo />}</div>
      {l.length > 0 && <FilasEventos lista={l} />}
      <Acciones><Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton></Acciones>
    </Parte>
  );
}

export function Mes() {
  const { estudio, hace } = useCharla(), { t, es, hoy, mes, eventos, resumen: r, esMesActual } = estudio;
  const dicho = mesAnio(mes, hoy, es), ido = `${mes.year}-${String(mes.month + 1).padStart(2, "0")}` < hoy.slice(0, 7);
  return (
    <Parte>
      <p>{t("En ", "In ")}<Luz c="fe">{dicho}</Luz>{r.n ? t(` ${ido ? "tuviste" : "tienes"} ${r.n === 1 ? "un evento" : `${enLetras(r.n, es)} eventos`}.`, ` you ${ido ? "had" : "have"} ${r.n === 1 ? "one event" : `${enLetras(r.n, es)} events`}.`) : ido ? t(" no tuviste nada.", " you had nothing.") : t(" no tienes nada todavía.", " you have nothing yet.")}</p>
      {r.n > 0 && <p>{r.falta > 0 ? <>{t("Te deben ", "They owe you ")}<Dinero key={dicho} v={r.falta} c="de" n={1} onClick={() => hace.deben(mes)} title={t("Ver quién", "See who")} />{t(" y ya cobraste ", " and you collected ")}<Dinero key={`c${dicho}`} v={r.cobrado} c="di" n={2} />.</> : <>{t("Ya cobraste los ", "You collected all ")}<Dinero key={`c${dicho}`} v={r.cobrado} c="di" n={2} />{t(" completos.", ".")}</>}</p>}
      {!r.n && !ido && <div className="frase-chico"><Proximo /></div>}
      {r.n > 0 && <FilasEventos lista={eventos} />}
      <Acciones>
        {!r.n && !ido && <Boton hace={() => hace.nueva("")}>{t("Hacer una reserva", "Make a booking")}</Boton>}
        <Boton suave hace={hace.inicio}>{esMesActual ? t("Volver al inicio", "Back to start") : t("Volver a hoy", "Back to today")}</Boton>
      </Acciones>
    </Parte>
  );
}

// ── quién te debe, y clientes ──
export function Deben({ mes }) {
  const { estudio, hace } = useCharla(), { t, es, hoy, todos } = estudio;
  const clave = mes ? `${mes.year}-${String(mes.month + 1).padStart(2, "0")}` : "";
  const l = useMemo(() => todos.filter((e) => e.falta > 0 && e.fecha.startsWith(clave)), [todos, clave]), total = suman(l, "falta"), idos = l.filter((e) => e.pasado);
  return (
    <Parte>
      <p>{l.length ? <>{t("Te deben ", "You are owed ")}<Dinero v={total} c="de" />{l.length === 1 ? t(" de un solo evento.", " from a single event.") : t(` de ${enLetras(l.length, es)} eventos.`, ` from ${enLetras(l.length, es)} events.`)}</> : t("Nadie te debe nada.", "No one owes you anything.")}</p>
      {(mes || idos.length > 0) && <div className="frase-chico">{mes && t(`Solo en ${mesAnio(mes, hoy, es)}. `, `Only in ${mesAnio(mes, hoy, es)}. `)}{mes && <Liga onClick={() => hace.deben()}>{t("Ver todos", "See all")}</Liga>}{mes && idos.length > 0 && " "}{idos.length > 0 && t(`${suman(idos, "falta") === total ? "Todo es" : `${estudio.dinero(suman(idos, "falta"))} son`} de eventos que ya pasaron.`, `${suman(idos, "falta") === total ? "All of it is" : `${estudio.dinero(suman(idos, "falta"))} is`} from past events.`)}</div>}
      {l.length > 0 && <FilasEventos lista={l} />}
      <Acciones><Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton></Acciones>
    </Parte>
  );
}

export function Cliente({ ids }) {
  const { estudio: { t, es, todos }, hace } = useCharla();
  const l = todos.filter((e) => ids.includes(e.id)), falta = suman(l, "falta"); if (!l.length) return <Ayuda nada />;
  return (
    <Parte largo={l[0].cliente.length}>
      <p><Luz c="pe">{l[0].cliente}</Luz>{t(` ${/ (?:y|e|&) /.test(l[0].cliente) ? "tienen" : "tiene"} ${enLetras(l.length, es)} eventos contigo.`, ` has ${enLetras(l.length, es)} events with you.`)}</p>
      <p>{falta > 0 ? <>{t("En total te deben ", "In total they owe you ")}<Dinero v={falta} c="de" n={1} />.</> : t("No te deben nada.", "They do not owe you anything.")}</p>
      <FilasEventos lista={l} />
      <Acciones><Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton></Acciones>
    </Parte>
  );
}

/** Hay más de una respuesta posible: que la persona elija. */
export function Elige({ para, ids, socios = [], nombre, pago }) {
  const { estudio: { t, es, todos, equipo }, hace, pila } = useCharla(), lista = useRef(null);
  useEffect(() => { lista.current?.querySelector("button")?.focus({ preventScroll: true }); }, []);      // para elegir con Enter o Tab
  const l = ids.map((i) => todos.find((e) => e.id === i)).filter(Boolean), quienes = new Set(l.map((e) => e.cliente)), gente = equipo.filter((s) => socios.includes(s.id));
  const elige = (e) => (para === "pago" ? hace.cobrar(e.id, pago) : para === "asignar" ? hace.confirmaAsignar(e.id, gente[0]?.id) : hace.evento(e.id));
  const pregunta = para === "pago" ? (nombre !== undefined ? t("¿Quién te pagó?", "Who paid you?") : t("¿Cuál te pagaron?", "Which one was paid?")) : para === "asignar" ? t(`¿A cuál va ${pila.get(gente[0]?.id)}?`, `Which one is ${pila.get(gente[0]?.id)} going to?`) : t("¿Cuál buscas?", "Which one do you mean?");
  return (
    <Parte>
      <p>{pregunta}</p>
      <div className="frase-chico">
        {nombre ? <>{t("No tengo a nadie que se llame ", "I have no one called ")}<b>{nombre}</b>. {l.length > 0 && t("Estos te deben:", "These owe you:")}</>
          : nombre === "" ? (l.length ? t("Estos te deben:", "These owe you:") : t("Ahora nadie te debe nada.", "No one owes you right now."))
            : quienes.size === 1 ? t(`${l[0].cliente} tiene ${enLetras(l.length, es)} eventos.`, `${l[0].cliente} has ${enLetras(l.length, es)} events.`) : t(`Hay ${enLetras(l.length + (para === "ver" ? gente.length : 0), es).replace("una", "uno")} que coinciden.`, `There are ${enLetras(l.length + (para === "ver" ? gente.length : 0), es)} matches.`)}
      </div>
      <ul ref={lista} className="frase-filas" data-testid="frase-elige">
        {para === "ver" && gente.map((s) => <li key={s.id} className="frase-fila"><span className="frase-fila-cuando">{t("Equipo", "Team")}</span><button type="button" className="frase-fila-quien" onClick={() => hace.socio(s.id)}><b>{s.nombre}</b><em>{s.rol}</em></button></li>)}
        {l.map((e, i) => <FilaElige key={e.id} e={e} n={i} elige={elige} />)}
      </ul>
      <Acciones><Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton></Acciones>
    </Parte>
  );
}
const FilaElige = ({ e, n, elige }) => {
  const { estudio: { es, hoy } } = useCharla();
  return <li className="frase-fila"><span className="frase-fila-cuando">{fechaCorta(e.fecha, es, hoy)}</span><button type="button" className="frase-fila-quien" title={e.cliente} onClick={() => elige(e)}><b>{e.cliente}</b><em>{elTipo(e.tipo, es)[1]}</em></button><Estado e={e} n={n} /></li>;
};

export function Guardada({ id }) {
  const { estudio: { t, es, hoy, todos }, hace } = useCharla();
  const e = todos.find((x) => x.id === id);
  if (!e) return <Parte><p>{t("Esa reserva ya no está.", "That booking is no longer there.")}</p><Acciones><Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton></Acciones></Parte>;
  const mas = todos.filter((x) => x.fecha === e.fecha && x.id !== id), c = cuando(e.fecha, hoy, es);
  return (
    <Parte largo={e.cliente.length}>
      <p>{t("Listo. ", "Done. ")}<Luz c="pe" n={0} data-testid="frase-evento" onClick={() => hace.abrir(id)} title={t("Abrir la reserva", "Open the booking")}>{e.cliente}</Luz>{t(` ${/ (?:y|e|&) /.test(e.cliente) ? "quedaron" : "quedó"} para `, " is booked for ")}{c.antes.replace(/^on /, "")}<Luz c="fe" n={1} onClick={() => hace.dia(e.fecha)} title={t("Ver ese día", "See that day")}>{c.dato}</Luz>.</p>
      <div className="frase-chico">{mas.length ? t(`Ese día también tienes ${mas.length === 1 ? `a ${mas[0].cliente}` : `otros ${enLetras(mas.length, true)} eventos`}. `, `That day you also have ${mas.length === 1 ? mas[0].cliente : `${enLetras(mas.length, false)} other events`}. `) : t("Ese día no tienes nada más. ", "You have nothing else that day. ")}{e.equipo.length ? <Van e={e} /> : <><Libres fecha={e.fecha} /><Van e={e} /></>}</div>
      <Acciones>
        <Boton hace={() => hace.abrir(id)}>{t("Abrir la reserva", "Open the booking")}</Boton>
        <Boton suave hace={() => hace.quitar(id)} data-testid="frase-deshacer">{t("Deshacer", "Undo")}</Boton>
        <Boton suave hace={hace.inicio}>{t("Volver al inicio", "Back to start")}</Boton>
      </Acciones>
    </Parte>
  );
}

// ── equipo ──
export function Equipo() {
  const { estudio, hace, pila } = useCharla(), { t, es, equipo, debeEquipo, nombreMes, esMesActual } = estudio;
  const conDeuda = equipo.filter((s) => s.debe > 0), n = conDeuda.length;
  if (!equipo.length) return <Parte><p>{t("Todavía no tienes equipo.", "You have no team yet.")}</p><div className="frase-chico">{t("Agrega a las personas que trabajan contigo y te digo quién va a cada evento y a quién le debes.", "Add the people who work with you and I will tell you who goes to each event and who you owe.")}</div><Acciones><Boton hace={() => hace.ir("/socios?clasico=1")}>{t("Administrar equipo", "Manage team")}</Boton></Acciones></Parte>;
  // con mucha gente van antes de la lista: al final quedarían escondidas
  const acciones = (
    <Acciones>
      {n > 1 && <Boton hace={() => estudio.pagarEquipo()} data-testid="frase-paga-todos">{t(`Pagar a ${n === 2 ? "los dos" : `los ${enLetras(n, true)}`}`, `Pay all ${enLetras(n, false)}`)}</Boton>}
      <Boton suave hace={() => hace.ir("/socios?clasico=1")}>{t("Administrar equipo", "Manage team")}</Boton>
    </Acciones>
  );
  return (
    <Parte>
      <p>{n === 0 ? t("No le debes a nadie.", "You do not owe anyone.") : n === 1 ? <>{t("Le debes ", "You owe ")}<Dinero v={debeEquipo} c="de" />{t(` a ${pila.get(conDeuda[0].id)}.`, ` to ${pila.get(conDeuda[0].id)}.`)}</> : <>{t("Les debes ", "You owe ")}<Dinero v={debeEquipo} c="de" />{t(` a ${enLetras(n, es)} personas.`, ` to ${enLetras(n, es)} people.`)}</>}</p>
      {equipo.length > 6 && acciones}
      <ul className="frase-filas">
        {equipo.map((s, i) => (
          <li key={s.id} className="frase-fila" data-socio>
            <button type="button" className="frase-fila-quien" title={[s.nombre, s.rol].filter(Boolean).join(", ")} onClick={() => hace.socio(s.id)}><b>{s.nombre}</b><em>{[s.rol, s.eventosMes > 0 && t(`${s.eventosMes} ${s.eventosMes === 1 ? "evento" : "eventos"} ${esMesActual ? "este mes" : `en ${nombreMes.toLowerCase()}`}`, `${s.eventosMes} ${s.eventosMes === 1 ? "event" : "events"} ${esMesActual ? "this month" : `in ${nombreMes}`}`)].filter(Boolean).join(", ")}</em></button>
            {s.debe > 0 ? <Dinero v={s.debe} c="de" n={i} /> : <Luz c="di" n={i}>{t("Al día", "Settled")}</Luz>}
            {s.debe > 0 ? <Boton suave hace={() => estudio.pagarEquipo(s.id)} data-testid={`frase-paga-${s.id}`} aria-label={t(`Pagar a ${s.nombre}`, `Pay ${s.nombre}`)}>{t("Pagar", "Pay")}</Boton> : <span />}
          </li>
        ))}
      </ul>
      {equipo.length <= 6 && acciones}
    </Parte>
  );
}

export function Socio({ id }) {
  const { estudio, hace, pila } = useCharla(), { t, es, equipo, todos } = estudio;
  const s = equipo.find((x) => x.id === id), suyos = useMemo(() => todos.filter((e) => e.equipo.some((p) => p.id === id)), [todos, id]);
  if (!s) return <Equipo />;
  const nombre = pila.get(id), pago = (e) => e.equipo.find((p) => p.id === id);
  // primero lo que falta pagarle; luego lo que viene
  const l = suyos.filter((e) => !pago(e).pagado || !e.pasado), vienen = suyos.filter((e) => !e.pasado).length;
  return (
    <Parte largo={nombre.length}>
      <p>{s.debe > 0 ? <>{t("A ", "You owe ")}<Luz c="pe" title={s.nombre}>{nombre}</Luz>{t(" le debes ", " ")}<Dinero key={id} v={s.debe} c="de" n={1} />{t(` de ${s.pendientes === 1 ? "un evento" : `${enLetras(s.pendientes, es)} eventos`}.`, ` for ${s.pendientes === 1 ? "one event" : `${enLetras(s.pendientes, es)} events`}.`)}</> : <>{t("No le debes nada a ", "You do not owe ")}<Luz c="pe" title={s.nombre}>{nombre}</Luz>{t(".", " anything.")}</>}</p>
      <div className="frase-chico">{s.rol ? `${s.rol}. ` : ""}{vienen ? t(`Tiene ${vienen === 1 ? "un evento" : `${enLetras(vienen, es)} eventos`} por delante.`, `${vienen === 1 ? "One event" : `${mayus(enLetras(vienen, es))} events`} coming up.`) : t("No tiene eventos por delante.", "No events coming up.")}</div>
      <Acciones>
        {s.debe > 0 && <Boton hace={() => estudio.pagarEquipo(id)} data-testid={`frase-paga-${id}`}>{t(`Pagar a ${nombre}`, `Pay ${nombre}`)}</Boton>}
        <Boton suave hace={() => hace.ir("equipo")}>{t("Ver a todo el equipo", "See the whole team")}</Boton>
      </Acciones>
      {l.length > 0 && <FilasEventosDe lista={l} pago={pago} />}
    </Parte>
  );
}
function FilasEventosDe({ lista, pago }) {
  const { estudio: { t, es, hoy, dinero }, hace } = useCharla();
  return <ul className="frase-filas">{lista.map((e, i) => { const p = pago(e); return <li key={e.id} className="frase-fila"><span className="frase-fila-cuando">{fechaCorta(e.fecha, es, hoy)}</span><button type="button" className="frase-fila-quien" title={e.cliente} onClick={() => hace.evento(e.id)}><b>{e.cliente}</b><em>{elTipo(e.tipo, es)[1]}</em></button>{p.pago > 0 ? <Luz c={p.pagado ? "di" : "de"} n={i}>{p.pagado ? t("Pagado", "Paid") : dinero(p.pago)}</Luz> : <Luz c="ti" n={i}>{t("Sin tarifa", "No rate")}</Luz>}</li>; })}</ul>;
}

// ── metas ──
export function Metas() {
  const { estudio, hace } = useCharla(), { t, es, hoy, metas, mes, meses } = estudio;
  const m = metas.meses[mes.month], dicho = mesAnio(mes, hoy, es), ido = `${mes.year}-${String(mes.month + 1).padStart(2, "0")}` < hoy.slice(0, 7);
  const pct = (v, de) => (de > 0 ? Math.round((v / de) * 100) : 0);
  const hay = metas.hay || metas.anual > 0, cambia = () => hace.ir("/metas?clasico=1");
  const venta = <Dinero key={dicho} v={m.venta} c={m.meta && m.venta < m.meta ? "de" : "di"} n={1} />;
  return (
    <Parte largo={80}>
      {m.meta > 0 ? (
        <>
          <p>{t("En ", "In ")}<Luz c="fe">{dicho}</Luz>{ido ? t(" reservaste ", " you booked ") : t(" llevas ", " you have booked ")}{venta}{t(" y tu meta es ", " and your goal is ")}{estudio.redondo(m.meta)}. {m.llego ? t(m.venta > m.meta ? `La pasaste por ${estudio.dinero(m.venta - m.meta)}.` : "Llegaste justo a tu meta.", m.venta > m.meta ? `You passed it by ${estudio.dinero(m.venta - m.meta)}.` : "You hit your goal exactly.") : ido ? t(`Te quedaste a ${estudio.dinero(m.meta - m.venta)}.`, `You were ${estudio.dinero(m.meta - m.venta)} short.`) : t(`Te faltan ${estudio.dinero(m.meta - m.venta)}: vas al ${pct(m.venta, m.meta)} %.`, `You need ${estudio.dinero(m.meta - m.venta)} more: you are at ${pct(m.venta, m.meta)}%.`)}</p>
        </>
      ) : (
        <>
          <p>{t("En ", "In ")}<Luz c="fe">{dicho}</Luz>{ido ? t(" reservaste ", " you booked ") : t(" llevas ", " you have booked ")}{venta}.</p>
          <p>{!metas.lista ? "" : metas.hay ? t("Ese mes no tiene meta.", "That month has no goal.") : t(`Todavía no tienes metas para ${metas.year}.`, `You have no goals for ${metas.year} yet.`)}</p>
        </>
      )}
      <div className="frase-chico">{metas.anual > 0 ? t(`En todo ${metas.year} van ${estudio.redondo(metas.venta)}, el ${pct(metas.venta, metas.anual)} % de tu meta.`, `All of ${metas.year} adds up to ${estudio.redondo(metas.venta)}, ${pct(metas.venta, metas.anual)}% of your goal.`) : metas.hay ? t(`En todo ${metas.year} van ${estudio.redondo(metas.venta)}.`, `All of ${metas.year} adds up to ${estudio.redondo(metas.venta)}.`) : metas.lista && t("Ponlas y te digo cada mes cuánto te falta.", "Set them and I will tell you each month how much is left.")} {hay && <button type="button" className="frase-mini" onClick={cambia}>{t("Cambiar metas", "Change goals")}</button>}</div>
      {metas.lista && !hay && <Acciones><Boton hace={cambia}>{t("Poner metas", "Set goals")}</Boton></Acciones>}
      <ul className="frase-meses">
        {metas.meses.map((x, i) => (
          <li key={i}><button type="button" aria-current={i === mes.month ? "true" : undefined} data-llego={x.llego || undefined} onClick={() => hace.mes({ year: metas.year, month: i })} style={{ "--n": i, "--v": x.meta > 0 ? Math.min(1, x.venta / x.meta) : 0 }}
            aria-label={x.meta > 0 ? t(`${meses[i]}: ${estudio.redondo(x.venta)} de ${estudio.redondo(x.meta)}, ${pct(x.venta, x.meta)} %`, `${meses[i]}: ${estudio.redondo(x.venta)} of ${estudio.redondo(x.meta)}, ${pct(x.venta, x.meta)}%`) : undefined}><b>{meses[i]}</b><span>{estudio.redondo(x.venta)}</span><em>{x.meta > 0 ? `${pct(x.venta, x.meta)} %` : ""}</em></button></li>
        ))}
      </ul>
    </Parte>
  );
}
