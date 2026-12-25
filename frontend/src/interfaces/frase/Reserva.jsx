// La reserva nueva que se llena sola mientras escribes la frase. Cada dato se puede corregir a mano y lo
// corregido manda sobre la frase. Fechas y horas se escriben como se dicen («el viernes», «4 y media»).
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CalendarDays, X } from "lucide-react";
import { createReservation } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { addTax, getOfferSettings, taxLabel } from "@/lib/offer";
import { toast } from "@/hooks/use-toast";
import { leerMonto } from "../useEstudio";
import { leerFecha, leerHora } from "./entender";
import { decirHora, enLetras, fechaLarga, mesDe } from "./decir";
import { useCharla } from "./charla";
import { Boton } from "./piezas";

const COLOR = { cliente: "pe", tipo: "ti", fecha: "fe", hora: "fe", lugar: "lu", total: "de", anticipo: "di" };
const negativo = (s) => /-\s*\d/.test(s);

export default function Reserva({ lee, manual, pon, cierra, alGuardar }) {
  const { estudio, tipos } = useCharla(), { t, es, hoy, todos, dinero } = estudio;
  const c = lee.campos;
  const [oferta, setOferta] = useState(null), [conImpuesto, setConImpuesto] = useState(true), [faltan, setFaltan] = useState(false), forma = useRef(null);
  useEffect(() => { let si = true; getOfferSettings().then((o) => si && setOferta(o)).catch(() => {}); return () => { si = false; }; }, []);

  const deFrase = { cliente: c.cliente, fecha: c.fecha && fechaLarga(c.fecha, hoy, es), hora: c.hora && decirHora(c.hora, es), lugar: c.lugar, total: c.total != null ? dinero(c.total) : "", anticipo: c.anticipo != null ? dinero(c.anticipo) : "" };
  const v = (k) => manual[k] ?? deFrase[k] ?? "";
  const tipo = manual.tipo ?? (c.tipo || tipos[0]?.key || "Boda");
  const fecha = manual.fecha === undefined ? c.fecha || "" : leerFecha(manual.fecha, hoy, !es), hora = manual.hora === undefined ? c.hora || "" : leerHora(manual.hora);
  const monto = (k) => (!v(k).trim() ? null : negativo(v(k)) ? NaN : leerMonto(v(k)));
  // la app suma el impuesto a las reservas nuevas si está en automático (igual que el formulario)
  const tasa = oferta?.tax?.enabled && oferta.tax.rate > 0 && conImpuesto ? oferta.tax.rate : 0;
  const precio = monto("total"), total = precio === null ? null : tasa ? addTax(precio, tasa) : precio, anticipo = monto("anticipo") ?? 0;
  const mismos = fecha ? todos.filter((e) => e.fecha === fecha) : [];
  const mal = {
    cliente: !v("cliente").trim() && t("¿Cómo se llama?", "What is the name?"),
    fecha: !fecha && (v("fecha") ? t("No entiendo esa fecha. Prueba «13 de marzo».", "I do not get that date. Try “March 13”.") : lee.mala ? t(`El ${lee.mala} no existe.`, `${lee.mala} does not exist.`) : lee.mes ? t(`¿Qué día de ${mesDe(lee.mes.month, es)}?`, `Which day in ${mesDe(lee.mes.month, es)}?`) : t("¿Qué día es?", "What day is it?")),
    hora: v("hora").trim() && !hora && t("No entiendo esa hora. Prueba «4 pm».", "I do not get that time. Try “4 pm”."),
    total: precio === null ? t("¿Cuánto vas a cobrar?", "How much will you charge?") : !(precio >= 0) && t("Escribe una cantidad.", "Enter an amount."),
    anticipo: !(anticipo >= 0) ? t("Escribe una cantidad.", "Enter an amount.") : total !== null && anticipo > total + 0.005 && t(`Es más que el total (${dinero(total)}).`, `That is more than the total (${dinero(total)}).`),
  };
  // mientras se escribe solo se avisa de lo que se escribió mal; lo vacío, al querer guardar
  const aviso = (k) => mal[k] && (faltan || v(k).trim() || (k === "fecha" && (lee.mala || lee.mes))) ? mal[k] : "";

  const guarda = async () => {
    const k = ["cliente", "fecha", "hora", "total", "anticipo"].find((x) => mal[x]);
    if (k) { setFaltan(true); forma.current?.querySelector(`[name="${k}"]`)?.focus(); return; }
    const pagado = total > 0 && anticipo >= total - 0.005;
    try {
      const doc = await createReservation({
        client_name: v("cliente").trim(), client_phone: c.telefono || "", client_email: "", event_type: tipo, event_date: fecha, event_time: hora, venue: v("lugar").trim(),
        guests_count: c.invitados || null, total_amount: total, advance_paid: pagado ? total : anticipo, status: pagado ? "Pagado" : "Reservado", notes: c.nota && !manual.tipo ? c.nota : "", package_type: "",
        tax_rate: tasa || null, tax_name: tasa ? oferta.tax.name || "IVA" : null,
      });
      await estudio.recargar(); alGuardar(doc);
    } catch (e) { toast({ title: t("No se pudo guardar", "Could not save"), description: apiMsg(e), variant: "destructive" }); }
  };
  const alSalir = (k) => { if (manual[k] === undefined) return; if (k === "fecha" && fecha) pon("fecha", fechaLarga(fecha, hoy, es)); if (k === "hora" && hora) pon("hora", decirHora(hora, es)); if ((k === "total" || k === "anticipo") && monto(k) >= 0 && monto(k) !== null) pon(k, dinero(monto(k))); };
  const campo = (k, nombre, ejemplo, mas) => (
    <div className="frase-campo" data-mal={!!aviso(k) || undefined}>
      <label htmlFor={`frase-${k}`}>{nombre}</label>
      <span className="frase-campo-linea">
        <input id={`frase-${k}`} name={k} data-testid={`frase-${k}`} type="text" autoComplete="off" spellCheck={false} className="frase-dato" data-c={COLOR[k]} data-lleno={v(k) ? true : undefined} value={v(k)} placeholder={ejemplo} onChange={(e) => pon(k, e.target.value)} onBlur={() => alSalir(k)} aria-invalid={!!aviso(k)} aria-describedby={aviso(k) ? `frase-mal-${k}` : undefined} />
        {mas}
      </span>
      {aviso(k) && <span className="frase-mal" id={`frase-mal-${k}`}>{aviso(k)}</span>}
    </div>
  );
  const elegirFecha = useRef(null);
  return (
    <motion.form ref={forma} className="frase-ficha" data-testid="frase-ficha" aria-label={t("Reserva nueva", "New booking")} initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }} onSubmit={(e) => e.preventDefault()}>
      <div className="frase-mes-cabeza"><h2>{t("Reserva nueva", "New booking")}</h2><button type="button" onClick={cierra} aria-label={t("Cerrar sin guardar", "Close without saving")} data-testid="frase-ficha-cerrar"><X size={22} /></button></div>
      {campo("cliente", t("Clientes", "Client"), t("Camila y Jorge", "Camila and Jorge"))}
      <div className="frase-campo">
        <label htmlFor="frase-tipo">{t("Tipo de evento", "Event type")}</label>
        <span className="frase-campo-linea"><select id="frase-tipo" name="tipo" data-testid="frase-tipo" className="frase-dato" data-c="ti" data-lleno value={tipo} onChange={(e) => pon("tipo", e.target.value)}>{tipos.map((x) => <option key={x.key} value={x.key}>{x.nombre}</option>)}{!tipos.some((x) => x.key === tipo) && <option value={tipo}>{tipo}</option>}</select></span>
        {c.nota && !manual.tipo && <span className="frase-ayudita">{t(`En las notas se anota «${c.nota}».`, `“${c.nota}” goes in the notes.`)}</span>}
      </div>
      {campo("fecha", t("Fecha", "Date"), t("Sábado 13 de marzo", "Saturday, March 13"), <><button type="button" className="frase-abre" aria-label={t("Elegir en un calendario", "Pick from a calendar")} onClick={() => elegirFecha.current?.showPicker?.()}><CalendarDays size={20} /></button><input ref={elegirFecha} type="date" className="frase-oculto" tabIndex={-1} aria-hidden="true" value={fecha} onChange={(e) => e.target.value && pon("fecha", fechaLarga(e.target.value, hoy, es))} /></>)}
      {mismos.length > 0 && <p className="frase-ayudita" data-junto>{mismos.length === 1 ? t(`Ese día ya tienes a ${mismos[0].cliente}.`, `That day you already have ${mismos[0].cliente}.`) : t(`Ese día ya tienes ${enLetras(mismos.length, true)} eventos.`, `That day you already have ${enLetras(mismos.length, false)} events.`)}</p>}
      {campo("hora", t("Hora", "Time"), t("Sin hora", "No time"))}
      {campo("lugar", t("Lugar", "Place"), t("Sin lugar", "No place"))}
      {campo("total", t("Total", "Total"), dinero(0))}
      {campo("anticipo", t("Anticipo", "Advance"), dinero(0))}
      {oferta?.tax?.enabled && oferta.tax.rate > 0 && <label className="frase-impuesto"><input type="checkbox" checked={conImpuesto} onChange={(e) => setConImpuesto(e.target.checked)} />{t(`Sumar ${taxLabel(oferta.tax.name, oferta.tax.rate)}`, `Add ${taxLabel(oferta.tax.name, oferta.tax.rate)}`)}{tasa > 0 && precio > 0 && t(`: total ${dinero(total)}`, `: total ${dinero(total)}`)}</label>}
      {/* de tipo submit: Enter en cualquier campo lo pulsa */}
      <div className="frase-guardar"><Boton type="submit" hace={guarda} data-testid="frase-guardar">{t("Guardar reserva", "Save booking")}</Boton></div>
    </motion.form>
  );
}
