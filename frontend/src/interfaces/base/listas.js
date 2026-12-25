// Buscar y filtrar reservas; ver y poner las metas. Sin aspecto: lo pone cada interfaz.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getMetasProgress, peekApi, upsertMeta } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { toast } from "@/hooks/use-toast";
import { useRecordado, leerMonto } from "../useEstudio";

const plano = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const ESTADOS = ["Reservado", "Pendiente", "Confirmado", "Pagado", "Completado", "Cancelado"];
/** { texto, setTexto, alcance: "mes" | "proximas" | "todas", tipo, estado, resultados, tipos, estados, limpiar } — con texto busca en todos los meses. */
export function useLista(estudio) {
  const [texto, setTexto] = useRecordado("lista-texto", ""), [alcance, setAlcance] = useRecordado("lista-alcance", "mes"), [tipo, setTipo] = useRecordado("lista-tipo", ""), [estado, setEstado] = useRecordado("lista-estado", "");
  const { lista, hoy, mes } = estudio, clave = `${mes.year}-${String(mes.month + 1).padStart(2, "0")}`;
  const indice = useMemo(() => new Map(lista.map((e) => [e.id, plano([e.cliente, e.telefono, e.telefono.replace(/\D/g, ""), e.tipoNombre, e.lugar, e.paquete, e.notas, e.estado, e.fecha, e.fecha.split("-").reverse().join("/")].join(" "))])), [lista]);
  const resultados = useMemo(() => {
    const palabras = plano(texto).split(/\s+/).filter(Boolean);
    return lista.filter((e) => (!tipo || e.tipo === tipo) && (!estado || e.estado === estado) && (palabras.length ? palabras.every((p) => indice.get(e.id).includes(p)) : alcance === "todas" || (alcance === "proximas" ? e.fecha >= hoy : e.fecha.startsWith(clave))));
  }, [lista, indice, texto, tipo, estado, alcance, hoy, clave]);
  const tipos = useMemo(() => [...new Map(lista.map((e) => [e.tipo, e.tipoNombre])).entries()].filter(([k]) => k).map(([k, nombre]) => ({ k, nombre })), [lista]);
  const estados = useMemo(() => ESTADOS.filter((x) => lista.some((e) => e.estado === x)), [lista]);
  return { texto, setTexto, alcance, setAlcance, tipo, setTipo, estado, setEstado, resultados, tipos, estados, hayFiltro: !!(texto || tipo || estado), limpiar: () => { setTexto(""); setTipo(""); setEstado(""); } };
}

/** Metas del año por tipo («ventas», «ganancias», «gastos»): lo que va, lo que se quiere y cómo ponerlo. */
export function useMetas(estudio) {
  const { t, dinero, mes, meses } = estudio, [tipo, setTipo] = useRecordado("metas-tipo", "ventas"), [year, setYear] = useRecordado("metas-year", mes.year);
  const [d, setD] = useState(() => peekApi(`/metas/progress?year=${year}&type=${tipo}`) ?? null), [error, setError] = useState(""), pedido = useRef(0);
  const lee = useCallback(async () => { const mio = ++pedido.current; try { const x = await getMetasProgress(year, tipo); if (mio === pedido.current) { setD(x); setError(""); } } catch (e) { if (mio === pedido.current) setError(apiMsg(e)); } }, [year, tipo]);
  useEffect(() => { const p = peekApi(`/metas/progress?year=${year}&type=${tipo}`); if (p) setD(p); lee(); }, [lee, year, tipo]);
  const pon = async (month, texto) => {
    const v = String(texto ?? "").trim() === "" ? 0 : leerMonto(texto);
    if (Number.isNaN(v) || (month === null && !(v > 0))) { toast({ title: t("Escribe un monto", "Enter an amount"), variant: "destructive" }); return false; }
    try { await upsertMeta({ year, month, type: tipo, amount: v }); toast({ title: month === null ? t(`Meta de ${year}: ${dinero(v)}`, `${year} goal: ${dinero(v)}`) : v > 0 ? t(`Meta de ${meses[month - 1]}: ${dinero(v)}`, `${meses[month - 1]} goal: ${dinero(v)}`) : t("Vuelve a la meta automática", "Back to the automatic goal") }); await lee(); return true; }
    catch (e) { toast({ title: t("No se pudo guardar", "Could not save"), description: apiMsg(e), variant: "destructive" }); return false; }
  };
  const val = d && d.year === year ? d : null, gastos = tipo === "gastos";
  const lista = Array.from({ length: 12 }, (_, i) => { const m = val?.months?.[i] || {}, va = Number(m.actual) || 0, meta = Number(m.goal) || 0; return { mes: i + 1, nombre: meses[i], va, meta, parte: meta > 0 ? va / meta : 0, llego: !gastos && meta > 0 && va >= meta, propia: !!m.is_custom, actual: year === +estudio.hoy.slice(0, 4) && i === +estudio.hoy.slice(5, 7) - 1, pasado: year < +estudio.hoy.slice(0, 4) || (year === +estudio.hoy.slice(0, 4) && i < +estudio.hoy.slice(5, 7) - 1) }; });
  const va = Number(val?.annual_actual) || 0, anual = Number(val?.annual_goal) || 0;
  return { tipo, setTipo, tipos: [{ k: "ventas", nombre: t("Ventas", "Sales") }, { k: "ganancias", nombre: t("Ganancias", "Earnings") }, { k: "gastos", nombre: t("Gastos", "Expenses") }], year, setYear, cargando: !val, error, gastos, meses: lista, va, anual, parte: anual > 0 ? va / anual : 0, falta: Math.max(0, anual - va), ponMes: (m, v) => pon(m, v), ponAnual: (v) => pon(null, v) };
}
