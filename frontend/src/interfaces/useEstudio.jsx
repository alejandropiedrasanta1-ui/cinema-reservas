// Datos y acciones que comparten todas las interfaces (Apariencia › Interfaz): el mes que se mira, sus
// eventos, el equipo y lo que se le debe, y las metas. Las acciones leen antes lo último del servidor
// (otra PC pudo cambiarlo) y se pueden deshacer desde el aviso.
import { confirmar } from "@/lib/confirmar";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, getMetasProgress, getReservations, getSocios, peekApi, updateReservation } from "@/lib/api";
import { apiMsg, localDate } from "@/lib/apiMsg";
import { getEventConfig, getEventTypeName } from "@/lib/eventConfig";
import { useSettings } from "@/context/SettingsContext";
import { toast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { enUso } from "@/lib/enUso";

export const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export const MESES_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
export const DIAS_EN = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
export const pad = (n) => String(n).padStart(2, "0");
export const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;                 // m: 0-11
export const diasDelMes = (y, m) => new Date(y, m + 1, 0).getDate();
export const diaSemana = (fecha) => (new Date(`${fecha}T00:00:00`).getDay() + 6) % 7;   // 0 = lunes
const DIA_MS = 86400000;
const entre = (a, b) => Math.round((new Date(`${b}T00:00:00`) - new Date(`${a}T00:00:00`)) / DIA_MS);
const cent = (n) => Math.round((Number(n) || 0) * 100) / 100;
// Un separador con tres cifras detrás es de miles
const cifra = (n) => {
  const ult = Math.max(n.lastIndexOf(","), n.lastIndexOf(".")), cola = ult < 0 ? "" : n.slice(ult + 1);
  return Number(cola.length > 0 && cola.length !== 3 ? `${n.slice(0, ult).replace(/[.,]/g, "")}.${cola}` : n.replace(/[.,]/g, ""));
};
/** «3,000», «1 500», «1.500,50», «Q 3000», «3 mil», «3 mil 500» o «2.5k» -> número. NaN si no hay, si es negativo o si no queda claro cuál es. */
export function leerMonto(texto) {
  const s = String(texto ?? "").toLowerCase().replace(/(\d)(?:\s+|['’])(?=\d{3}(?!\d))/g, "$1");
  const n = s.match(/\d[\d.,]*/g);
  if (!n || /^\D*[-−–]/.test(s)) return NaN;        // «-5» no es un pago de 5
  const mil = /^\D*\d[\d.,]*\s*(mil|k)\b/.test(s), v = cifra(n[0]) * (mil ? 1000 : 1);
  if (n.length === 1) return v;
  const resto = cifra(n[1]);                        // «3 mil 500» son 3500; dos cantidades sueltas no se adivinan
  return mil && n.length === 2 && resto < 1000 && /\d\s*(mil|k)\s*(y\s+|con\s+)?\d/.test(s) ? v + resto : NaN;
}
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])/;

// Lo que se estaba mirando se conserva al abrir una reserva (u otra página) y volver
const memoria = new Map();
/** useState que recuerda su valor al salir de la interfaz y volver. */
export function useRecordado(clave, inicial) {
  const [v, setV] = useState(() => (memoria.has(clave) ? memoria.get(clave) : typeof inicial === "function" ? inicial() : inicial));
  useEffect(() => { memoria.set(clave, v); }, [clave, v]);
  return [v, setV];
}

function normaliza(r, hoy, socios) {
  const fecha = FECHA.test(r.event_date || "") ? r.event_date.slice(0, 10) : "";
  const cfg = getEventConfig(r.event_type), total = cent(r.total_amount), pagado = cent(r.advance_paid);
  const dias = fecha ? entre(hoy, fecha) : null;
  return {
    id: r.id, fecha, dia: fecha ? +fecha.slice(8, 10) : 0, semana: fecha ? diaSemana(fecha) : 0, hora: r.event_time || "",
    tipo: r.event_type || "", tipoNombre: getEventTypeName(r.event_type) || "Evento", color: cfg.fg, Icono: cfg.icon,
    cliente: (r.client_name || "").trim() || "Sin nombre", lugar: r.venue || "", invitados: r.guests_count || 0, paquete: r.package_type || "",
    telefono: r.client_phone || "", notas: r.notes || "", estado: r.status || "",
    total, pagado, falta: Math.max(0, cent(total - pagado)), parte: total > 0 ? Math.min(1, Math.max(0, pagado / total)) : 1,
    dias, pasado: dias !== null && dias < 0,
    equipo: (r.assigned_partners || []).filter(Boolean).map((p) => ({ id: p.socio_id, nombre: socios.get(p.socio_id)?.name || p.name || "—", rol: p.role || socios.get(p.socio_id)?.role || "", pago: cent(p.payment), pagado: p.payment_status === "Pagado" })),
  };
}

export function useEstudio() {
  const { language, formatMoney, formatCurrency, currencySymbol, eventConfigs, animations, darkMode } = useSettings();
  const es = language !== "en";
  const t = useCallback((esp, eng) => (es ? esp : eng), [es]);
  const [reservas, setReservas] = useState(() => peekApi("/reservations") ?? null);
  const [socios, setSocios] = useState(() => peekApi("/socios") ?? null);
  const [error, setError] = useState("");
  const [hoy, setHoy] = useState(() => localDate());
  const [mes, setMes] = useRecordado("mes", () => ({ year: +localDate().slice(0, 4), month: +localDate().slice(5, 7) - 1 }));
  const [metasDatos, setMetas] = useState(() => peekApi(`/metas/progress?year=${mes.year}&type=ventas`) ?? null);
  const vivo = useRef(true);
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);

  const guardados = useRef(0);                    // sube con cada guardado: una lista pedida antes no lo puede tapar
  const recargar = useCallback(async () => {
    const antes = guardados.current;
    try {
      const [r, s] = await Promise.all([getReservations(), getSocios()]);
      if (!vivo.current) return;
      if (guardados.current === antes) setReservas(r); else setReservas((l) => l || r);
      setSocios(s); setError("");
    } catch (e) { if (vivo.current) setError(apiMsg(e)); }
  }, []);
  useEffect(() => { recargar(); }, [recargar]);
  const [vuelta, setVuelta] = useState(0);        // tras cambiar algo, las metas se vuelven a pedir
  useEffect(() => {
    let si = true;
    getMetasProgress(mes.year, "ventas").then((m) => { if (si) setMetas(m); }).catch(() => {});
    return () => { si = false; };
  }, [mes.year, vuelta]);
  // si la app se queda abierta de un día para otro, «hoy» avanza; y al volver a la ventana se refresca
  useEffect(() => {
    const id = setInterval(() => { if (enUso()) setHoy(localDate()); }, 60000);
    const foco = () => { setHoy(localDate()); recargar(); };
    window.addEventListener("focus", foco);
    return () => { clearInterval(id); window.removeEventListener("focus", foco); };
  }, [recargar]);

  const porId = useMemo(() => new Map((socios || []).map((s) => [s.id, s])), [socios]);
  // eventConfigs no se usa aquí, pero al cambiar un tipo de evento cambian su nombre y su color
  const normal = useCallback((r) => normaliza(r, hoy, porId), [hoy, porId, eventConfigs]);      // eslint-disable-line react-hooks/exhaustive-deps
  // todas, también las canceladas y las que no tienen fecha (para buscar)
  const lista = useMemo(() => (reservas || []).map(normal).sort((a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999") || (a.hora || "99").localeCompare(b.hora || "99") || a.cliente.localeCompare(b.cliente)), [reservas, normal]);
  const activos = useMemo(() => lista.filter((e) => e.estado !== "Cancelado"), [lista]);
  const crudo = useCallback((id) => (reservas || []).find((r) => r.id === id) || null, [reservas]);
  const todos = useMemo(() => activos.filter((e) => e.fecha)
    .sort((a, b) => (a.fecha + (a.hora || "99")).localeCompare(b.fecha + (b.hora || "99")) || a.cliente.localeCompare(b.cliente)), [activos]);
  const clave = `${mes.year}-${pad(mes.month + 1)}`;
  const eventos = useMemo(() => todos.filter((e) => e.fecha.startsWith(clave)), [todos, clave]);
  const proximo = useMemo(() => todos.find((e) => e.fecha >= hoy && e.estado !== "Completado") || null, [todos, hoy]);
  const resumen = useMemo(() => {
    const total = cent(eventos.reduce((s, e) => s + e.total, 0)), falta = cent(eventos.reduce((s, e) => s + e.falta, 0));
    return { n: eventos.length, total, falta, cobrado: cent(total - falta) };
  }, [eventos]);
  const equipo = useMemo(() => {
    const m = new Map((socios || []).map((s) => [s.id, { id: s.id, nombre: s.name, rol: s.role || "", foto: s.photo && s.photo_content_type ? `data:${s.photo_content_type};base64,${s.photo}` : "", debe: 0, pagado: 0, pendientes: 0, eventos: 0, eventosMes: 0 }]));
    for (const e of activos) for (const p of e.equipo) {      // también lo de reservas sin fecha: igual se debe
      const s = m.get(p.id); if (!s) continue;
      s.eventos += 1; if (e.fecha.startsWith(clave)) s.eventosMes += 1;
      if (p.pagado) s.pagado = cent(s.pagado + p.pago); else if (p.pago > 0) { s.debe = cent(s.debe + p.pago); s.pendientes += 1; }
    }
    return [...m.values()].sort((a, b) => b.debe - a.debe || a.nombre.localeCompare(b.nombre));
  }, [socios, activos, clave]);
  const metas = useMemo(() => {
    const d = metasDatos?.year === mes.year ? metasDatos : null;
    const ventas = Array(12).fill(0); for (const e of todos) if (+e.fecha.slice(0, 4) === mes.year) ventas[+e.fecha.slice(5, 7) - 1] += e.total;
    const meses = ventas.map((v, i) => { const meta = d?.months?.[i]?.goal || 0; return { mes: i, venta: cent(v), meta, llego: meta > 0 && v >= meta }; });
    return { year: mes.year, meses, venta: cent(ventas.reduce((a, b) => a + b, 0)), anual: d?.annual_goal || 0, lista: !!d, hay: meses.some((x) => x.meta > 0) };
  }, [metasDatos, mes.year, todos]);

  // ── acciones ──
  const aplica = useCallback((doc) => { if (!vivo.current || !doc?.id) return; guardados.current += 1; setReservas((l) => (l || []).map((r) => (r.id === doc.id ? { ...r, ...doc } : r))); }, []);
  const guarda = useCallback(async (id, cambios) => { const doc = await updateReservation(id, cambios); aplica(doc); return doc; }, [aplica]);
  const reciente = (id) => api.get(`/reservations/${id}`, { noCache: true }).then((r) => r.data);
  const falla = useCallback((e) => { toast({ title: t("No se pudo guardar", "Could not save"), description: apiMsg(e), variant: "destructive" }); recargar(); return false; }, [t, recargar]);
  const avisa = useCallback((title, deshacer) => {
    const { dismiss } = toast({ title, duration: 9000, action: deshacer && (
      <ToastAction altText={t("Deshacer", "Undo")} onClick={async () => { dismiss(); try { await deshacer(); setVuelta((v) => v + 1); toast({ title: t("Deshecho", "Undone") }); } catch (e) { falla(e); } }}>{t("Deshacer", "Undo")}</ToastAction>) });
  }, [t, falla]);

  /** Suma un pago del cliente. Devuelve true si se guardó. Si completa el total, queda «Pagado». */
  const cobrar = useCallback(async (id, monto) => {
    const m = cent(typeof monto === "number" ? monto : leerMonto(monto));
    if (!(m > 0)) { toast({ title: t("Escribe cuánto te pagaron", "Enter how much you were paid"), variant: "destructive" }); return false; }
    try {
      const r = await reciente(id), total = cent(r.total_amount), antes = cent(r.advance_paid), ahora = cent(antes + m);
      if (ahora > total + 0.005) { aplica(r); toast({ title: t(`Solo faltan ${formatMoney(Math.max(0, total - antes))}`, `Only ${formatMoney(Math.max(0, total - antes))} left`), description: t("El pago no puede pasar del total.", "The payment cannot exceed the total."), variant: "destructive" }); return false; }
      const completa = ahora >= total && ["", "Pendiente", "Confirmado", "Reservado"].includes(r.status || "");
      await guarda(id, { advance_paid: ahora, ...(completa ? { status: "Pagado" } : {}) });
      avisa(t(`${formatMoney(m)} de ${r.client_name}`, `${formatMoney(m)} from ${r.client_name}`), async () => { const x = await reciente(id); await guarda(id, { advance_paid: Math.max(0, cent(cent(x.advance_paid) - m)), ...(completa && x.status === "Pagado" ? { status: r.status || "Reservado" } : {}) }); });
      return true;
    } catch (e) { return falla(e); }
  }, [t, formatMoney, aplica, guarda, avisa, falla]);

  /** Marca como pagado lo que se le debe a un socio (o a todos, sin id). Pregunta antes: toca varios eventos. */
  const pagarEquipo = useCallback(async (socioId = null) => {
    try {
      const lista = (await api.get("/reservations", { noCache: true })).data.filter((r) => r.status !== "Cancelado");
      const toca = (p) => p && p.payment_status !== "Pagado" && cent(p.payment) > 0 && (socioId ? p.socio_id === socioId : porId.has(p.socio_id));
      const conDeuda = lista.filter((r) => (r.assigned_partners || []).some(toca));
      const monto = conDeuda.reduce((s, r) => s + r.assigned_partners.filter(toca).reduce((x, p) => x + cent(p.payment), 0), 0);
      if (!conDeuda.length) { toast({ title: t("No hay pagos pendientes", "Nothing pending") }); return false; }
      const quien = socioId ? porId.get(socioId)?.name : t("todo tu equipo", "your whole team");
      if (!(await confirmar({ tipo: "cobro", titulo: t(`¿Pagar ${formatMoney(monto)} a ${quien}?`, `Pay ${formatMoney(monto)} to ${quien}?`), detalle: conDeuda.length === 1 ? t("1 evento", "1 event") : t(`${conDeuda.length} eventos`, `${conDeuda.length} events`), si: t("Pagar", "Pay") }))) return false;
      const hechos = [];                       // [reserva, socios que se marcaron]
      const pon = async (id, ids, estado) => { const r = await reciente(id); await guarda(id, { assigned_partners: (r.assigned_partners || []).map((p) => (ids.includes(p.socio_id) ? { ...p, payment_status: estado } : p)) }); };
      const deshacer = async () => { for (const [id, ids] of hechos) await pon(id, ids, "Pendiente"); };
      try { for (const r of conDeuda) { const ids = r.assigned_partners.filter(toca).map((p) => p.socio_id); await pon(r.id, ids, "Pagado"); hechos.push([r.id, ids]); } }
      catch (e) {
        if (!hechos.length) return falla(e);
        recargar(); avisa(t(`Solo se marcaron ${hechos.length} de ${conDeuda.length} eventos. Vuelve a intentarlo para los que faltan.`, `Only ${hechos.length} of ${conDeuda.length} events were marked. Try again for the rest.`), deshacer); return false;
      }
      avisa(t(`${formatMoney(monto)} pagados a ${quien}`, `${formatMoney(monto)} paid to ${quien}`), deshacer);
      return true;
    } catch (e) { return falla(e); }
  }, [t, formatMoney, porId, guarda, avisa, falla, recargar]);

  /** Agrega a un socio a un evento con su tarifa. */
  const asignar = useCallback(async (id, socioId) => {
    const s = porId.get(socioId); if (!s) return false;
    try {
      const r = await reciente(id), actual = r.assigned_partners || [];
      if (actual.some((p) => p.socio_id === socioId)) { aplica(r); toast({ title: t(`${s.name} ya está en ese evento`, `${s.name} is already on that event`) }); return false; }
      await guarda(id, { assigned_partners: [...actual, { socio_id: s.id, name: s.name, role: s.role, payment: cent(s.rate_per_event), payment_status: "Pendiente" }] });
      avisa(t(`${s.name} va a ${r.client_name}`, `${s.name} added to ${r.client_name}`), async () => { const x = await reciente(id); await guarda(id, { assigned_partners: (x.assigned_partners || []).filter((p) => p.socio_id !== socioId) }); });
      return true;
    } catch (e) { return falla(e); }
  }, [porId, t, aplica, guarda, avisa, falla]);

  /** Marca pagado (o pendiente) a un socio en un solo evento. */
  const alternarPago = useCallback(async (id, socioId) => {
    try {
      const r = await reciente(id), p = (r.assigned_partners || []).find((x) => x.socio_id === socioId); if (!p) { aplica(r); return false; }
      const antes = p.payment_status, ahora = antes === "Pagado" ? "Pendiente" : "Pagado", nombre = porId.get(socioId)?.name || p.name;
      const pon = async (estado) => { const x = await reciente(id); await guarda(id, { assigned_partners: (x.assigned_partners || []).map((q) => (q.socio_id === socioId ? { ...q, payment_status: estado } : q)) }); };
      await pon(ahora); avisa(ahora === "Pagado" ? t(`${nombre} pagado`, `${nombre} paid`) : t(`${nombre}: pendiente`, `${nombre}: pending`), () => pon(antes)); return true;
    } catch (e) { return falla(e); }
  }, [porId, t, aplica, guarda, avisa, falla]);

  const cambiarMes = useCallback((d) => setMes((m) => { const f = typeof d === "number" ? new Date(m.year, m.month + d, 1) : new Date(d.year, d.month, 1); return { year: f.getFullYear(), month: f.getMonth() }; }), [setMes]);
  const irHoy = useCallback(() => cambiarMes({ year: +hoy.slice(0, 4), month: +hoy.slice(5, 7) - 1 }), [cambiarMes, hoy]);

  return {
    cargando: !reservas || !socios, error, recargar, es, t, animaciones: animations, oscuro: darkMode,
    hoy, mes, cambiarMes, irHoy, esMesActual: hoy.startsWith(clave),
    nombreMes: (es ? MESES : MESES_EN)[mes.month], meses: es ? MESES : MESES_EN, dias: es ? DIAS : DIAS_EN,
    eventos, todos, proximo, resumen, equipo, debeEquipo: cent(equipo.reduce((s, x) => s + x.debe, 0)), metas,
    lista, socios, crudo, normal, aplicar: aplica, alternarPago,
    cobrar, pagarEquipo, asignar, dinero: formatMoney, redondo: formatCurrency, simbolo: currencySymbol,
  };
}
