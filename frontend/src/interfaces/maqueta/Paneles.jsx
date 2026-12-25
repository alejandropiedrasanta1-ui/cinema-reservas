// La columna de texto: lo que se dice del mes, de un día, de un evento, del equipo y de las metas.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { leerMonto } from "../useEstudio";
import { Entra } from "./Tableros";
import { cuando, enLista, escalaTitulo, mayuscula, menosMovimiento, useUnaVez } from "./ayudas";

/** Cantidad que sube o baja contando cuando cambia. */
function Cifra({ n, texto }) {
  const el = useRef(null), antes = useRef(n), f = useRef(texto);
  useEffect(() => { f.current = texto; });
  useLayoutEffect(() => {
    const a = antes.current, e = el.current; antes.current = n;
    if (a === n || menosMovimiento()) return;
    let id; const t0 = performance.now();
    const paso = () => { const k = Math.min(1, (performance.now() - t0) / 1000), v = 1 - (1 - k) ** 4; e.textContent = f.current(k < 1 ? Math.round(a + (n - a) * v) : n); if (k < 1) id = requestAnimationFrame(paso); };
    paso();
    return () => { cancelAnimationFrame(id); e.textContent = f.current(n); };
  }, [n]);
  return <span ref={el}>{texto(n)}</span>;
}

function Cifras({ estudio, a, b, deQuien }) {
  const f = estudio.dinero;
  return (
    <dl className="maqueta-cifras" style={deQuien ? { "--c": deQuien } : undefined}>
      {[a, b].map(([n, dice, cristal]) => <div key={dice}><dt>{dice}</dt><dd data-cristal={cristal || undefined} data-largo={f(n).length > 11 || undefined}><Cifra n={n} texto={f} /></dd></div>)}
    </dl>
  );
}

function Titulo({ children, className = "" }) {
  return <h1 tabIndex={-1} className={`maqueta-titulo ${className}`} title={children.length > 40 ? children : undefined} style={{ "--k": escalaTitulo(children) }}>{children}</h1>;
}

/** Fila de arriba (cambiar de mes, de evento o volver) y contenido, que entra de nuevo con cada clave. */
export function Hoja({ clave, arriba, entra, children }) {
  return (
    <section className="maqueta-hoja">
      <div className="maqueta-arriba">{arriba}</div>
      <Entra key={clave} entra={entra} className="maqueta-cuerpo" data-clave={clave}>{children}</Entra>
    </section>
  );
}
export function Pasos({ antes, despues, onPaso, hayAntes = true, hayDespues = true }) {
  return (
    <span className="maqueta-pasos">
      <button type="button" aria-label={antes} title={antes} disabled={!hayAntes} onClick={() => onPaso(-1)}><ChevronLeft size={20} /></button>
      <button type="button" aria-label={despues} title={despues} disabled={!hayDespues} onClick={() => onPaso(1)}><ChevronRight size={20} /></button>
    </span>
  );
}

/** Los eventos como lista normal: lo mismo que la maqueta, sin 3D. */
export function Lista({ eventos, estudio, onElige, onSenala }) {
  const { t } = estudio;
  return (
    <ul className="maqueta-lista" data-testid="maqueta-lista" style={{ "--n": eventos.length }}>
      {eventos.map((e) => (
        <li key={e.id}>
          <button type="button" onClick={() => onElige(e)} onPointerEnter={() => onSenala(`e:${e.id}`)} onPointerLeave={() => onSenala(null)} onFocus={() => onSenala(`e:${e.id}`)} onBlur={() => onSenala(null)} style={{ "--c": e.color }}>
            <b className="maqueta-num" data-hoy={e.dias === 0 || undefined}>{e.dia}</b>
            <span className="maqueta-corta"><strong title={e.cliente}>{e.cliente}</strong><small>{[e.tipoNombre, e.hora].filter(Boolean).join(", ")}</small></span>
            <span className="maqueta-resta">{!e.total ? t("Sin precio", "No price") : e.falta ? t(`Faltan ${estudio.redondo(e.falta)}`, `${estudio.redondo(e.falta)} left`) : t("Pagado", "Paid")}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PanelMes({ estudio, lista, setLista, onElige, onSenala, nueva, irA }) {
  const { t, eventos, resumen, nombreMes, proximo, cargando, error, todos } = estudio;
  const [ocupado, reintenta] = useUnaVez(estudio.recargar);
  if (cargando && error) return <><Titulo className="maqueta-medio">{t("No se pudieron traer tus eventos", "Your events could not be loaded")}</Titulo><p>{error}</p><button type="button" className="maqueta-boton" disabled={ocupado} onClick={reintenta}>{t("Reintentar", "Try again")}</button></>;
  if (cargando) return <><Titulo>{nombreMes}</Titulo><p className="maqueta-tarda" role="status">{t("Trayendo tus eventos…", "Loading your events…")}</p></>;
  if (!eventos.length) {
    return (
      <>
        <Titulo>{nombreMes}</Titulo>
        <p>{todos.length ? t(`No tienes nada en ${nombreMes.toLowerCase()} todavía.`, `Nothing booked in ${nombreMes} yet.`) : t("Aquí va a crecer tu mes: cada evento es una torre, y se llena de color cuando te pagan.", "Your month will grow here: each event is a tower that fills with color as you get paid.")}</p>
        <button type="button" className="maqueta-boton" onClick={() => nueva()}>{todos.length ? t("Crear una reserva", "Create a booking") : t("Crear tu primera reserva", "Create your first booking")}</button>
        {proximo && <p className="maqueta-suave">{t("Lo próximo es", "Next up is")} <button type="button" className="maqueta-enlace" onClick={() => irA(proximo)}>{proximo.cliente}</button>, {cuando(proximo, t)}.</p>}
      </>
    );
  }
  const tipos = [...new Map(eventos.map((e) => [e.tipoNombre, e.color]))], n = resumen.n;
  return (
    <>
      <Titulo>{nombreMes}</Titulo>
      <p>{t(`${n} ${n === 1 ? "evento" : "eventos"}. El color es lo cobrado; el cristal, lo que falta.`, `${n} ${n === 1 ? "event" : "events"}. Color is what you have collected; glass is what is left.`)}</p>
      <Cifras estudio={estudio} a={[resumen.cobrado, t("cobrado", "collected")]} b={[resumen.falta, t("por cobrar", "to collect"), true]} />
      {!lista && <ul className="maqueta-leyenda" aria-label={t("Colores", "Colors")}>{tipos.slice(0, 6).map(([nombre, c]) => <li key={nombre} style={{ "--c": c }} title={nombre}><span>{nombre}</span></li>)}{tipos.length > 6 && <li data-mas>{t(`y ${tipos.length - 6} más`, `and ${tipos.length - 6} more`)}</li>}</ul>}
      {lista && <Lista eventos={eventos} estudio={estudio} onElige={onElige} onSenala={onSenala} />}
      <button type="button" className="maqueta-enlace maqueta-ver" aria-expanded={lista} data-testid="maqueta-ver-lista" onClick={() => setLista(!lista)}>{lista ? t("Ocultar la lista", "Hide the list") : t("Ver como lista", "See as a list")}</button>
    </>
  );
}

const fechaLarga = (e, estudio) => estudio.t(`${estudio.dias[e.semana]} ${e.dia}`, `${estudio.dias[e.semana]} ${e.dia}`);

export function PanelDia({ fecha, semana, eventos, estudio, onElige, onSenala, nueva }) {
  const { t } = estudio, n = eventos.length, titulo = mayuscula(`${estudio.dias[semana]} ${+fecha.slice(8)}`);
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <p>{n ? t(`${n} eventos ese día.`, `${n} events that day.`) : fecha < estudio.hoy ? t("No hubo nada ese día.", "Nothing happened that day.") : t("Ese día lo tienes libre.", "That day is free.")}</p>
      {n > 0 && <Lista eventos={eventos} estudio={estudio} onElige={onElige} onSenala={onSenala} />}
      <button type="button" className="maqueta-boton" data-testid="maqueta-nueva-dia" onClick={() => nueva(fecha)}>{n ? t("Agregar otra ese día", "Add another that day") : t("Nueva reserva ese día", "New booking that day")}</button>
    </>
  );
}

function Pago({ e, estudio }) {
  const { t } = estudio, [monto, setMonto] = useState(""), campo = useRef(null);
  const [ocupado, cobra] = useUnaVez(async () => {
    // «-5» no es un pago: que lo rechace igual que un cero, en vez de leerlo como 5
    if (await estudio.cobrar(e.id, /-\s*[\d.,]/.test(monto) ? -1 : leerMonto(monto))) setMonto(""); else campo.current?.focus();
  });
  return (
    <form className="maqueta-pago" onSubmit={(x) => { x.preventDefault(); cobra(); }}>
      <span className="maqueta-pregunta"><label htmlFor="maqueta-monto">{t("¿Cuánto te pagaron?", "How much were you paid?")}</label><button type="button" className="maqueta-enlace" onClick={() => { setMonto(String(e.falta)); campo.current?.focus(); }}>{t("Todo lo que falta", "Everything left")}</button></span>
      <span className="maqueta-fila">
        <input ref={campo} id="maqueta-monto" data-testid="cobro-monto" inputMode="decimal" autoComplete="off" maxLength={18} placeholder={estudio.simbolo} value={monto} onChange={(x) => setMonto(x.target.value)} />
        <button type="submit" className="maqueta-boton" data-testid="cobro-ok" disabled={ocupado} aria-busy={ocupado}>{t("Registrar pago", "Record payment")}</button>
      </span>
    </form>
  );
}

/** Botón que abre la lista de quienes aún no van a ese evento. */
function Sumar({ e, estudio }) {
  const { t } = estudio, libres = estudio.equipo.filter((s) => !e.equipo.some((p) => p.id === s.id)), [abierto, setAbierto] = useState(null), caja = useRef(null);      // null o dónde va el menú
  const [ocupado, asigna] = useUnaVez(async (id) => { await estudio.asignar(e.id, id); });
  useEffect(() => {
    if (!abierto) return;
    caja.current.querySelector("li button")?.focus({ preventScroll: true });
    const fuera = (x) => { if (!caja.current?.contains(x.target)) setAbierto(null); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [abierto]);
  if (!libres.length) return null;
  // fuera de la columna (que recorta lo que se sale): debajo del botón, o encima si abajo no cabe
  const abre = (x) => {
    const b = x.currentTarget.getBoundingClientRect(), m = x.currentTarget.closest(".maqueta").getBoundingClientRect(), abajo = m.bottom - b.bottom - 20;
    setAbierto(abajo > 190 ? { left: b.left - m.left, top: b.bottom - m.top + 8, maxHeight: abajo } : { left: b.left - m.left, bottom: m.bottom - b.top + 8, maxHeight: b.top - m.top - 20 });
  };
  const cierra = () => { setAbierto(null); caja.current.querySelector("button").focus(); };
  const tecla = (x) => {
    if (x.key === "Escape" && abierto) { x.stopPropagation(); cierra(); return; }
    const paso = { ArrowDown: 1, ArrowUp: -1 }[x.key]; if (!paso || !abierto) return;
    x.preventDefault(); const l = [...caja.current.querySelectorAll("li button")]; l[(l.indexOf(document.activeElement) + paso + l.length) % l.length]?.focus();
  };
  return (
    <span className="maqueta-sumar" ref={caja} onKeyDown={tecla}>
      <button type="button" className="maqueta-enlace" data-testid="maqueta-sumar" aria-haspopup="true" aria-expanded={!!abierto} disabled={ocupado} onClick={(x) => (abierto ? setAbierto(null) : abre(x))}>{e.equipo.length ? t("Agregar a alguien", "Add someone") : t("Elegir quién va", "Choose who goes")}</button>
      {abierto && <ul className="maqueta-menu" style={abierto}>{libres.map((s) => <li key={s.id}><button type="button" onClick={() => { cierra(); asigna(s.id); }}><strong>{s.nombre}</strong><small>{s.rol}</small></button></li>)}</ul>}
    </span>
  );
}

export function PanelEvento({ e, estudio, abrir }) {
  const { t, es } = estudio, van = e.equipo.map((p) => p.nombre), cortos = van.map((n) => n.split(" ")[0]);
  const lugar = [e.lugar, e.invitados ? t(`${e.invitados} ${e.invitados === 1 ? "invitado" : "invitados"}`, `${e.invitados} ${e.invitados === 1 ? "guest" : "guests"}`) : ""].filter(Boolean).join(", ");
  return (
    <>
      <Titulo>{e.cliente}</Titulo>
      <div className="maqueta-datos">
        <p>{e.tipoNombre}, {fechaLarga(e, estudio)}{e.hora ? t(` a las ${e.hora}`, ` at ${e.hora}`) : ""} <span className="maqueta-suave">({cuando(e, t)})</span></p>
        <p title={lugar} className={lugar ? "maqueta-dos" : "maqueta-suave"}>{lugar || t("Todavía sin lugar", "No venue yet")}</p>
        <div title={van.join(", ")}>{van.length ? t(`${van.length === 1 ? "Va" : "Van"} ${enLista(cortos, es)}`, `${enLista(cortos, es)} ${van.length === 1 ? "is" : "are"} going`) : <span className="maqueta-suave">{t("Nadie asignado", "Nobody assigned")}</span>} <Sumar e={e} estudio={estudio} /></div>
      </div>
      {e.total > 0 ? <Cifras estudio={estudio} deQuien={e.color} a={[e.pagado, t("cobrado", "collected")]} b={[e.falta, t("por cobrar", "to collect"), true]} /> : <p className="maqueta-nota">{t("Todavía no tiene precio. Ponlo en su ficha para registrar pagos.", "It has no price yet. Set it on its page to record payments.")}</p>}
      {e.falta > 0 && <Pago e={e} estudio={estudio} />}
      {e.total > 0 && !e.falta && <p className="maqueta-nota" role="status">{e.pagado > e.total ? t(`Te pagaron ${estudio.dinero(Math.round((e.pagado - e.total) * 100) / 100)} de más.`, `You were paid ${estudio.dinero(Math.round((e.pagado - e.total) * 100) / 100)} extra.`) : t("Está pagado completo.", "It is paid in full.")}</p>}
      <button type="button" className={e.falta > 0 ? "maqueta-enlace maqueta-ver" : "maqueta-boton"} data-testid="maqueta-ficha" onClick={() => abrir(e.id)}>{t("Ver ficha", "Open booking")}</button>
    </>
  );
}

export function PanelMetas({ estudio, promedio, ir }) {
  const { t, metas, redondo } = estudio, llegan = metas.meses.filter((m) => m.llego).length, faltan = metas.meses.filter((m) => m.meta > 0 && !m.llego).length, con = metas.meses.filter((m) => m.meta > 0);
  const iguales = con.every((m) => Math.abs(m.meta - promedio) < 1), n = (k) => t(`${k} ${k === 1 ? "mes" : "meses"}`, `${k} ${k === 1 ? "month" : "months"}`);
  if (!metas.hay) {
    return (
      <>
        <Titulo>{String(metas.year)}</Titulo>
        <p className="maqueta-tarda">{t(`Cada torre es lo que vendiste en un mes. Todavía no pusiste metas para ${metas.year}.`, `Each tower is what you sold in a month. You have not set goals for ${metas.year} yet.`)}</p>
        <button type="button" className="maqueta-boton maqueta-tarda" onClick={() => ir("/metas?clasico=1")}>{t("Poner metas", "Set goals")}</button>
      </>
    );
  }
  return (
    <>
      <Titulo>{String(metas.year)}</Titulo>
      <p>{t(`Cada torre es un mes. La lámina de cristal es tu meta${iguales ? "" : " promedio"}: ${redondo(promedio)} al mes.`, `Each tower is a month. The sheet of glass is your ${iguales ? "" : "average "}goal: ${redondo(promedio)} a month.`)}</p>
      <dl className="maqueta-cifras">
        <div style={{ "--c": "var(--llega)" }}><dt>{iguales ? t("ya la pasan", "are past it") : t("ya llegaron a la suya", "reached theirs")}</dt><dd>{n(llegan)}</dd></div>
        <div style={{ "--c": "var(--falta)" }}><dt>{t("por llenar", "to fill")}</dt><dd>{n(faltan)}</dd></div>
      </dl>
      <p className="maqueta-nota">{metas.anual > 0 ? t(`Llevas ${redondo(metas.venta)} de ${redondo(metas.anual)} en el año.`, `You are at ${redondo(metas.venta)} of ${redondo(metas.anual)} for the year.`) : t(`Llevas ${redondo(metas.venta)} en el año.`, `You are at ${redondo(metas.venta)} for the year.`)}</p>
      <button type="button" className="maqueta-boton" onClick={() => ir("/metas?clasico=1")}>{t("Cambiar metas", "Change goals")}</button>
    </>
  );
}

export function PanelEquipo({ estudio, ir }) {
  const { t, equipo, debeEquipo, cargando } = estudio, n = equipo.length, admin = () => ir("/socios?clasico=1");
  const [ocupado, paga] = useUnaVez(() => estudio.pagarEquipo());
  if (cargando) return <PanelMes estudio={estudio} />;
  if (!n) return <><Titulo>{t("Equipo", "Team")}</Titulo><p>{t("Todavía no tienes a nadie. Cuando agregues a tu gente, cada persona será una torre.", "You have nobody yet. Once you add your people, each person will be a tower.")}</p><button type="button" className="maqueta-boton" onClick={admin}>{t("Agregar a tu equipo", "Add your team")}</button></>;
  const conDeuda = equipo.filter((s) => s.debe > 0).length;
  return (
    <>
      <Titulo>{t("Equipo", "Team")}</Titulo>
      <p>{t("Cada torre es una persona. El color es lo que ya le pagaste; el cristal, lo que le debes.", "Each tower is a person. Color is what you have paid them; glass is what you owe them.")}</p>
      <Cifras estudio={estudio} a={[Math.round(equipo.reduce((s, x) => s + x.pagado, 0) * 100) / 100, t("pagado", "paid")]} b={[debeEquipo, conDeuda ? t(`le debes a ${conDeuda}`, `owed to ${conDeuda}`) : t("no debes nada", "nothing owed"), true]} />
      <span className="maqueta-fila">
        {debeEquipo > 0 && <button type="button" className="maqueta-boton" data-testid="pagar-todos" disabled={ocupado} aria-busy={ocupado} onClick={() => paga()}>{t("Pagar a todos", "Pay everyone")}</button>}
        <button type="button" className={debeEquipo > 0 ? "maqueta-enlace" : "maqueta-boton"} onClick={admin}>{t("Administrar equipo", "Manage team")}</button>
      </span>
    </>
  );
}

export function PanelPersona({ s, color, estudio, ir, irA }) {
  const { t, todos } = estudio, sigue = todos.filter((e) => !e.pasado && e.equipo.some((p) => p.id === s.id));
  const [ocupado, paga] = useUnaVez(() => estudio.pagarEquipo(s.id));
  return (
    <>
      {s.foto && <img className="maqueta-foto" src={s.foto} alt="" />}
      <Titulo>{s.nombre}</Titulo>
      <div className="maqueta-datos">
        {s.rol && <p>{s.rol}</p>}
        <p>{s.eventos ? t(`${s.eventos} ${s.eventos === 1 ? "evento" : "eventos"}, ${s.eventosMes || "ninguno"} en ${estudio.nombreMes.toLowerCase()}`, `${s.eventos} ${s.eventos === 1 ? "event" : "events"}, ${s.eventosMes || "none"} in ${estudio.nombreMes}`) : <span className="maqueta-suave">{t("Todavía no va a ningún evento", "Not on any event yet")}</span>}</p>
      </div>
      <Cifras estudio={estudio} deQuien={color} a={[s.pagado, t("pagado", "paid")]} b={[s.debe, t("le debes", "you owe"), true]} />
      <span className="maqueta-fila">
        {s.debe > 0 && <button type="button" className="maqueta-boton" data-testid="pagar-persona" disabled={ocupado} aria-busy={ocupado} onClick={() => paga()}>{t(`Pagar ${estudio.dinero(s.debe)}`, `Pay ${estudio.dinero(s.debe)}`)}</button>}
        <button type="button" className={s.debe > 0 ? "maqueta-enlace" : "maqueta-boton"} onClick={() => ir("/socios?clasico=1")}>{t("Administrar equipo", "Manage team")}</button>
      </span>
      {sigue.length > 0 && <p className="maqueta-suave">{t("Lo próximo:", "Next:")} <button type="button" className="maqueta-enlace" onClick={() => irA(sigue[0])}>{sigue[0].cliente}</button>, {cuando(sigue[0], t)}{sigue.length > 1 ? t(` (y ${sigue.length - 1} más)`, ` (and ${sigue.length - 1} more)`) : ""}</p>}
    </>
  );
}
