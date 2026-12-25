// Monitor: lo que hay bajo el cabezal. Cambia por corte, sin transición, como al mover un cabezal de verdad
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { cuando, fechaLarga, mayuscula, nDia, tipoDe, tono } from "./util";

const escala = (s) => (s.length <= 22 ? 1 : s.length <= 40 ? 0.74 : s.length <= 62 ? 0.56 : 0.46);      // nombres largos: letra más chica
const Titulo = ({ children: s }) => <h1 title={s} style={{ "--k": escala(s) }}>{s}</h1>;
const Cuenta = ({ antes, valor, despues }) => <div className="sala-cuenta">{antes}<strong>{valor}</strong>{despues}</div>;

export default function Visor(props) {
  const { estudio, vista, elegido } = props, { t } = estudio;
  if (estudio.cargando) return estudio.error ? (
    <section className="sala-visor sala-papel" role="alert"><div className="sala-cuadro"><p>{estudio.error}</p><Titulo>{t("No se pudo leer tu agenda", "Could not read your schedule")}</Titulo><div className="sala-fila"><button type="button" onClick={estudio.recargar}>{t("Reintentar", "Try again")}</button></div></div></section>
  ) : <section className="sala-visor" aria-busy="true"><p className="sala-espera sala-tarde">{t("Abriendo tu agenda…", "Opening your schedule…")}</p></section>;
  return vista === "metas" ? <DeMeta {...props} /> : elegido ? <DeEvento {...props} e={elegido} /> : <DeMes {...props} />;
}

function DeEvento({ estudio, e, med, datos, poner, cortos, asignando, recien, abrirMenu, menuAbierto }) {
  const { t } = estudio, d = nDia(e.fecha), lista = datos.porDia.get(d) || [e], i = lista.indexOf(e);
  const gente = e.equipo.map((p) => ({ ...p, corto: cortos.get(p.id) || p.nombre.split(" ")[0] }));
  const espera = asignando?.id === e.id && !e.equipo.some((p) => p.id === asignando.socioId) ? cortos.get(asignando.socioId) : "";
  // los que caben en la fila sin llegar a la cuenta de días
  let queda = med.dentro * 0.66 * 0.7 - med.u * 4, caben = 0;
  for (const p of gente) { queda -= p.corto.length * med.u * 0.62 + med.u * 2.4; if (queda < 0) break; caben++; }
  const invitados = e.invitados ? t(`${e.invitados.toLocaleString("es-GT")} ${e.invitados === 1 ? "invitado" : "invitados"}`, `${e.invitados.toLocaleString("en-US")} ${e.invitados === 1 ? "guest" : "guests"}`) : "";
  const dias = Math.abs(e.dias);
  return (
    <section className="sala-visor" style={{ "--c": tono(e.color) }} aria-label={t("Monitor", "Monitor")}>
      <div className="sala-cuadro">
        <p className="sala-una">{tipoDe(e, t)}, {fechaLarga(d, estudio)}{e.hora ? t(` a las ${e.hora}`, ` at ${e.hora}`) : ""}</p>
        <Titulo>{e.cliente}</Titulo>
        <p className="sala-una" title={e.lugar}>{e.lugar || t("Lugar por definir", "Venue to be decided")}</p>
        <p className="sala-una">{[invitados, e.paquete && t(`paquete ${e.paquete}`, `${e.paquete} package`)].filter(Boolean).join(", ")}</p>
      </div>
      {lista.length > 1 && (
        <div className="sala-mismo">
          <button type="button" aria-label={t("Evento anterior de ese día", "Previous event that day")} disabled={!i} onClick={() => poner(d, lista[i - 1].id)}><ChevronLeft size="1.1em" /></button>
          <span>{t(`${i + 1} de ${lista.length} ese día`, `${i + 1} of ${lista.length} that day`)}</span>
          <button type="button" aria-label={t("Evento siguiente de ese día", "Next event that day")} disabled={i === lista.length - 1} onClick={() => poner(d, lista[i + 1].id)}><ChevronRight size="1.1em" /></button>
        </div>
      )}
      <div className="sala-equipo">
        {gente.slice(0, caben).map((p) => <span key={p.id} title={[p.nombre, p.rol].filter(Boolean).join(", ")} data-nuevo={recien === `${e.id}:${p.id}` || undefined}>{p.corto}</span>)}
        {gente.length > caben && <span title={gente.slice(caben).map((p) => p.nombre).join(", ")}>{caben ? `+${gente.length - caben}` : t(`${gente.length} personas`, `${gente.length} people`)}</span>}
        {espera && <span className="sala-pendiente">{espera}</span>}
        <button type="button" data-testid="agregar-equipo" aria-haspopup="menu" aria-expanded={menuAbierto} aria-label={t("Agregar a alguien", "Add someone")} title={t("Agregar a alguien", "Add someone")} onClick={(ev) => abrirMenu(ev.currentTarget)}><Plus size="1.15em" strokeWidth={2.6} />{!gente.length && !espera && <em>{t("Agregar equipo", "Add team")}</em>}</button>
      </div>
      {dias === 0 ? <Cuenta valor={t("Hoy", "Today")} /> : <Cuenta antes={e.pasado ? t("hace", "") : ""} valor={dias} despues={e.pasado ? t(dias === 1 ? "día" : "días", dias === 1 ? "day ago" : "days ago") : t(dias === 1 ? "día" : "días", dias === 1 ? "day" : "days")} />}
    </section>
  );
}

function DeMes({ estudio, pos, hoyN, poner, nueva }) {
  const { t, resumen: r, proximo: s, mes, dinero, todos } = estudio, esHoy = pos.dia === hoyN && !pos.ver;
  const n = r.n, nombre = `${estudio.nombreMes}${estudio.esMesActual ? "" : ` ${mes.year}`}`;
  const siguiente = s && (esHoy || !n || estudio.esMesActual);
  return (
    <section className="sala-visor sala-papel" aria-label={t("Monitor", "Monitor")}>
      <div className="sala-cuadro">
        <p className="sala-una">{esHoy ? t(`Hoy es ${fechaLarga(hoyN, estudio)}`, `Today is ${fechaLarga(hoyN, estudio)}`) : nombre}</p>
        <Titulo>{!todos.length ? t("Tu línea de tiempo está vacía", "Your timeline is empty") : !n ? t("Sin eventos", "No events") : t(`${n} ${n === 1 ? "evento" : "eventos"}${estudio.esMesActual ? " este mes" : ""}`, `${n} ${n === 1 ? "event" : "events"}${estudio.esMesActual ? " this month" : ""}`)}</Titulo>
        {!todos.length ? <p>{t("Crea tu primera reserva y aparecerá aquí abajo, en su día.", "Create your first booking and it will show up below, on its day.")}</p>
          : siguiente ? <p className="sala-dos">{t(`El siguiente es ${cuando(s.dias, t)}:`, `The next one is ${cuando(s.dias, t)}:`)}<br />{s.cliente}, {tipoDe(s, t).toLowerCase()}.</p>
            : <p className="sala-dos">{n ? (r.falta > 0 ? t(`Faltan por cobrar ${dinero(r.falta)}.`, `${dinero(r.falta)} still to collect.`) : t("Todo está cobrado.", "Everything is collected.")) : t("No tienes eventos por venir.", "You have no upcoming events.")}</p>}
        <div className="sala-fila">
          {siguiente && <button type="button" data-testid="ver-siguiente" onClick={() => poner(nDia(s.fecha), s.id)}>{t("Ver el siguiente", "See the next one")}</button>}
          {!n && <button type="button" data-testid="crear-vacio" onClick={() => nueva(pos.dia > hoyN ? new Date(pos.dia * 86400000).toISOString().slice(0, 10) : "")}>{t("Crear una reserva", "Create a booking")}</button>}
        </div>
      </div>
      {siguiente && (s.dias === 0 ? <Cuenta valor={t("Hoy", "Today")} /> : <Cuenta valor={s.dias} despues={t(s.dias === 1 ? "día" : "días", s.dias === 1 ? "day" : "days")} />)}
    </section>
  );
}

function DeMeta({ estudio, ir }) {
  const { t, metas, mes, resumen, redondo } = estudio, m = metas.meses[mes.month], parte = m.meta > 0 ? Math.round((m.venta / m.meta) * 100) : 0;
  return (
    <section className={`sala-visor ${m.meta > 0 ? "" : "sala-papel"}`} style={{ "--c": m.meta > 0 ? (m.llego ? "var(--verde)" : "var(--naranja)") : undefined }} aria-label={t("Monitor", "Monitor")}>
      <div className="sala-cuadro">
        <p className="sala-una">{mayuscula(estudio.nombreMes)} {mes.year}, {resumen.n ? t(`${resumen.n} ${resumen.n === 1 ? "evento" : "eventos"}`, `${resumen.n} ${resumen.n === 1 ? "event" : "events"}`) : t("sin eventos", "no events")}</p>
        <Titulo>{redondo(m.venta)}</Titulo>
        <p className="sala-una">{!(m.meta > 0) ? t("Vendido en el mes", "Sold this month") : m.llego ? t(`Llegaste a la meta de ${redondo(m.meta)}`, `You reached the ${redondo(m.meta)} goal`) : t(`Faltan ${redondo(m.meta - m.venta)} para la meta`, `${redondo(m.meta - m.venta)} to go`)}</p>
        <div className="sala-fila"><button type="button" onClick={() => ir("agenda")}>{t("Ver el mes en la agenda", "See the month in the schedule")}</button></div>
      </div>
      {m.meta > 0 && (parte < 1000 ? <Cuenta valor={`${parte}%`} despues={t("de la meta", "of the goal")} /> : <Cuenta valor={Math.round(parte / 100)} despues={t("veces la meta", "times the goal")} />)}
    </section>
  );
}
