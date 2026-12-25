// Todo lo que se puede hacer con una reserva abierta, sin aspecto: cada interfaz lo dibuja a su manera.
//   const f = useFicha(id, estudio)     (montar con key={id}: cada reserva empieza de cero)
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { deleteReceipt, deleteReservation, getReservation, peekApi, receiptSrc, updateReservation, uploadReceipt } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { confirmar } from "@/lib/confirmar";
import { shrinkImage } from "@/lib/imageTools";
import { splitTax } from "@/lib/offer";
import { toast } from "@/hooks/use-toast";
import { usePdf } from "@/components/ExportCard";
import { ponGuardia } from "./guardia";

export const CAMPOS = [
  { k: "client_name", tipo: "text", es: "Cliente", en: "Client", obligatorio: true }, { k: "event_date", tipo: "date", es: "Fecha", en: "Date" }, { k: "event_time", tipo: "time", es: "Hora", en: "Time" },
  { k: "venue", tipo: "text", es: "Lugar", en: "Venue" }, { k: "guests_count", tipo: "number", es: "Invitados", en: "Guests" }, { k: "package_type", tipo: "text", es: "Paquete", en: "Package" },
  { k: "client_phone", tipo: "tel", es: "Teléfono", en: "Phone" }, { k: "client_email", tipo: "email", es: "Correo", en: "Email" }, { k: "notes", tipo: "textarea", es: "Notas", en: "Notes" },
];
export const LUGARES = [{ k: "maquillaje", es: "Maquillaje", en: "Makeup" }, { k: "ceremonia", es: "Ceremonia", en: "Ceremony" }, { k: "fiesta", es: "Fiesta", en: "Party" }];
const ARCHIVOS = ["image/jpeg", "image/png", "image/gif", "image/webp", "application/pdf"];
const borradorDe = (r) => Object.fromEntries(CAMPOS.map(({ k }) => [k, r?.[k] ?? ""]));
const lugaresDe = (r) => LUGARES.map(({ k }) => ({ type: k, address: "", waze_url: "", ...((r?.locations || []).find((l) => l.type === k) || {}) }));
const otro = (a, b) => String(a ?? "") !== String(b ?? "");
/** «maps.app.goo.gl/…» pegado sin https:// también abre el mapa. */
export const enlaceMapa = (url) => { const u = String(url || "").trim(); if (!u) return ""; if (/^(https?|geo|waze):/i.test(u)) return u; return /^[a-z][\w+.-]*:/i.test(u) ? "" : `https://${u.replace(/^\/+/, "")}`; };

export function useFicha(id, estudio) {
  const { t, recargar, aplicar, crudo, normal, salirA } = estudio, hacerPdf = usePdf();
  const [r, setR] = useState(() => peekApi(`/reservations/${id}`) ?? crudo(id) ?? null), rRef = useRef(r), turno = useRef(0), vivo = useRef(true);
  const [noExiste, setNoExiste] = useState(false), [error, setError] = useState(""), [ocupado, setOcupado] = useState(""), [guardado, setGuardado] = useState(0);
  const [borrador, setBorrador] = useState(() => borradorDe(r)), [lugares, setLugares] = useState(() => lugaresDe(r));
  useEffect(() => { vivo.current = true; return () => { vivo.current = false; }; }, []);
  // lo nuevo del servidor entra sin borrar lo que se está escribiendo
  const recibe = useCallback((d) => {
    const antes = rRef.current; rRef.current = d; setR(d);
    const nuevo = borradorDe(d), viejo = borradorDe(antes); setBorrador((b) => (antes ? Object.fromEntries(Object.keys(nuevo).map((k) => [k, otro(b[k], viejo[k]) ? b[k] : nuevo[k]])) : nuevo));
    const ln = lugaresDe(d), lv = lugaresDe(antes); setLugares((l) => (antes ? l.map((x, i) => (otro(x.address, lv[i].address) || otro(x.waze_url, lv[i].waze_url) ? x : ln[i])) : ln));
  }, []);
  const lee = useCallback(async () => {
    const mio = ++turno.current;
    try { const d = await getReservation(id); if (vivo.current && mio === turno.current) { setError(""); recibe(d); } }
    catch (e) { if (!vivo.current) return; if (e?.response?.status === 404) { setNoExiste(true); setR(null); } else setError(apiMsg(e)); }
  }, [id, recibe]);
  useEffect(() => { lee(); }, [lee]);
  // un cobro hecho desde aquí (o desde la agenda) también cambia lo que se ve en la ficha
  const enLista = crudo(id);
  useEffect(() => { const a = rRef.current; if (enLista && a && ["advance_paid", "status", "total_amount"].some((k) => otro(enLista[k], a[k]))) recibe({ ...a, ...enLista }); }, [enLista, recibe]);

  const guardaCampos = useCallback(async (cambios, aviso) => {
    turno.current += 1; const d = await updateReservation(id, cambios), todo = { ...rRef.current, ...cambios, ...(d?.id ? d : {}) };
    if (vivo.current) recibe(todo); aplicar(todo); if (aviso) toast({ title: aviso }); return todo;
  }, [id, recibe, aplicar]);
  const conAviso = async (que, fn) => { if (ocupado) return false; setOcupado(que); try { await fn(); return true; } catch (e) { toast({ title: t("No se pudo guardar", "Could not save"), description: apiMsg(e), variant: "destructive" }); return false; } finally { if (vivo.current) setOcupado(""); } };

  const base = borradorDe(r), sucio = !!r && Object.keys(borrador).some((k) => otro(borrador[k], base[k]));
  const lb = lugaresDe(r), lugaresSucio = lugares.some((x, i) => otro(x.address, lb[i].address) || otro(x.waze_url, lb[i].waze_url));
  const guardar = async () => {
    if (!r || (!sucio && !lugaresSucio)) return true;
    if (!String(borrador.client_name).trim()) { toast({ title: t("El nombre es obligatorio", "The name is required"), variant: "destructive" }); return false; }
    const cambios = {};
    for (const k of Object.keys(borrador)) {
      let v = typeof borrador[k] === "string" ? borrador[k].trim() : borrador[k];
      if (k === "guests_count") { if (v === "") v = null; else { v = parseInt(v, 10); if (Number.isNaN(v)) { toast({ title: t("Invitados debe ser un número", "Guests must be a number"), variant: "destructive" }); return false; } } } else if (v === "") v = null;
      if (otro(r[k], v)) cambios[k] = v;
    }
    if (lugaresSucio) cambios.locations = lugares;
    if (!Object.keys(cambios).length) { setBorrador(base); return true; }
    const si = await conAviso("guardar", () => guardaCampos(cambios, t("Cambios guardados", "Changes saved")));
    if (si) { setBorrador(borradorDe(rRef.current)); setGuardado(Date.now()); setTimeout(() => vivo.current && setGuardado(0), 1600); }
    return si;
  };
  const pendiente = sucio || lugaresSucio;
  useEffect(() => {
    if (!pendiente) return undefined;
    const quita = ponGuardia(() => confirmar({ tipo: "guardar", titulo: t("¿Salir sin guardar?", "Leave without saving?"), si: t("Salir", "Leave") }));
    const cierra = (e) => e.preventDefault(); window.addEventListener("beforeunload", cierra);
    return () => { quita(); window.removeEventListener("beforeunload", cierra); };
  }, [pendiente, t]);

  // ── equipo de este evento ──
  const parte = r?.assigned_partners || [], ponEquipo = (l, aviso) => conAviso("equipo", () => guardaCampos({ assigned_partners: l }, aviso));
  const equipo = {
    disponibles: estudio.equipo.filter((s) => !parte.some((p) => p.socio_id === s.id)),
    agregar: async (socioId, pago) => { const s = (estudio.socios || []).find((x) => x.id === socioId); if (!s) { toast({ title: t("Elige a alguien", "Choose someone"), variant: "destructive" }); return false; } const m = String(pago ?? "").trim() === "" ? Number(s.rate_per_event) || 0 : Math.max(0, parseFloat(pago) || 0); return ponEquipo([...parte, { socio_id: s.id, name: s.name, role: s.role, payment: m, payment_status: "Pendiente" }], t(`${s.name} asignado`, `${s.name} assigned`)); },
    quitar: (socioId) => ponEquipo(parte.filter((p) => p.socio_id !== socioId), t("Se quitó del evento", "Removed from the event")),
    alternarPago: (socioId) => { const p = parte.find((x) => x.socio_id === socioId), ya = p?.payment_status === "Pagado"; return ponEquipo(parte.map((x) => (x.socio_id === socioId ? { ...x, payment_status: ya ? "Pendiente" : "Pagado" } : x)), ya ? t(`${p.name}: pendiente`, `${p.name}: pending`) : t(`${p.name} pagado`, `${p.name} paid`)); },
  };
  // ── comprobantes ──
  const comprobantes = {
    lista: (r?.receipt_images || []).map((c) => ({ id: c.id, nombre: c.filename || c.name || "", pdf: !String(c.content_type || "").startsWith("image/"), src: receiptSrc(c), crudo: c })),
    subir: (archivos) => conAviso("subir", async () => {
      for (const a of Array.from(archivos || [])) {
        if (!ARCHIVOS.includes(a.type)) { toast({ title: t("Ese archivo no se puede usar", "That file cannot be used"), description: t("Elige una foto o un PDF.", "Choose a photo or a PDF."), variant: "destructive" }); continue; }
        const chica = a.type.startsWith("image/") && a.size > 500_000 ? await shrinkImage(a, { max: 2000, quality: 0.85 }).catch(() => a) : a;
        await uploadReceipt(id, chica.size < a.size ? chica : a); toast({ title: t("Comprobante subido", "Receipt uploaded") });
      }
      await lee();
    }),
    quitar: async (cid) => { if (!(await confirmar({ titulo: t("¿Eliminar comprobante?", "Delete receipt?"), si: t("Eliminar", "Delete") }))) return false; return conAviso("subir", async () => { await deleteReceipt(id, cid); await lee(); }); },
  };

  const e = useMemo(() => (r ? normal(r) : null), [r, normal]), { base: sinImpuesto, tax: impuesto } = splitTax(r?.total_amount, r?.tax_rate);
  const costoEquipo = parte.reduce((s, p) => s + (Number(p.payment) || 0), 0);
  return {
    id, r, e, noExiste, error, reintentar: lee, ocupado, guardado: !!guardado,
    borrador, poner: (k, v) => setBorrador((b) => ({ ...b, [k]: v })), lugares, ponerLugar: (k, campo, v) => setLugares((l) => l.map((x) => (x.type === k ? { ...x, [campo]: v } : x))), sucio: pendiente, guardar,
    descartar: () => { setBorrador(borradorDe(r)); setLugares(lugaresDe(r)); },
    equipo, costoEquipo, queda: Math.round((sinImpuesto - costoEquipo) * 100) / 100, impuesto, comprobantes,
    marcarPagado: () => { const total = Number(r?.total_amount) || 0; if (total <= 0) { toast({ title: t("Primero pon el precio", "Set the price first"), variant: "destructive" }); return Promise.resolve(false); } return conAviso("cobrar", () => guardaCampos({ advance_paid: total, status: "Pagado" }, t("Marcada como pagada", "Marked as paid"))); },
    ponerEstado: (status) => conAviso("estado", () => guardaCampos({ status }, t("Estado cambiado", "Status changed"))),
    pdf: async () => { setOcupado("pdf"); try { await hacerPdf("one", r); } catch (x) { toast({ title: apiMsg(x, t("No se pudo crear el PDF", "Could not create the PDF")), variant: "destructive" }); } finally { if (vivo.current) setOcupado(""); } },
    borrar: async () => { if (!(await confirmar({ titulo: t(`¿Eliminar a ${e?.cliente}?`, `Delete ${e?.cliente}?`), detalle: t("No se puede deshacer.", "This cannot be undone."), si: t("Eliminar", "Delete") }))) return false; const si = await conAviso("borrar", async () => { await deleteReservation(id); toast({ title: t("Reserva eliminada", "Booking deleted") }); }); if (si) { recargar(); salirA("agenda"); } return si; },
    recargar: async () => { await lee(); recargar(); },
  };
}
