import { EscenaMensaje } from "@/components/motion/escenas/Ajustes";
// Mensaje para el cliente: el editor (Ajustes › Mensaje para el cliente) y los botones
// Copiar / WhatsApp que lo usan (formulario y detalle de la reserva). Ver lib/offer.js.
import Ayuda from "@/components/motion/Ayuda";
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Loader2, MessageCircle, RotateCcw, Save } from "lucide-react";
import { Section } from "@/components/appearance/SectionShell";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { getEventTypeList } from "@/lib/eventConfig";
import {
  DEFAULT_MESSAGE, MESSAGE_VARS, addTax, copyText, fillMessage, getOfferSettings, messageData, openWhatsApp, saveOfferSettings,
} from "@/lib/offer";

/** offer / includes: si no se pasan, se piden al servidor. */
export function ClientMessageButtons({ reservation, offer: given, includes: givenInc, disabled = false }) {
  const { formatMoney } = useSettings();
  const [own, setOwn] = useState(null);
  const [packages, setPackages] = useState([]);
  const [copied, setCopied] = useState(false);
  const alone = given === undefined;
  useEffect(() => {
    if (!alone) return undefined;
    let alive = true;
    getOfferSettings().then((o) => { if (alive) setOwn(o); }).catch(() => {});
    api.get("/offer/packages").then((r) => { if (alive) setPackages(r.data?.packages || []); }).catch(() => {});
    return () => { alive = false; };
  }, [alone]);

  const offer = alone ? own : given;
  const build = () => {
    const pk = (reservation.package_type || "").toLowerCase();
    const includes = givenInc || packages.find((p) => p.name.toLowerCase() === pk)?.includes || [];
    return fillMessage(offer?.message, messageData(reservation, { money: formatMoney, settings: offer || {}, includes }));
  };
  const copy = async () => {
    await copyText(build());
    setCopied(true); setTimeout(() => setCopied(false), 1800);
  };
  const cls = "h-10 rounded-xl border text-xs font-bold disabled:opacity-40 flex items-center justify-center gap-1.5 transition-colors";
  const hint = disabled ? "Llena cliente, fecha y monto primero" : undefined;
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={copy} disabled={disabled} title={hint} data-testid="copy-confirmation"
          className={`${cls} border-slate-200 bg-white text-slate-600 hover:border-slate-400`}>
          {copied ? <><Check size={14} strokeWidth={3} className="text-emerald-600" /> Copiado</> : <><Copy size={13} /> Copiar mensaje</>}
        </button>
        <button type="button" disabled={disabled} title={hint} data-testid="whatsapp-confirmation"
          onClick={() => openWhatsApp(reservation.client_phone, build(), offer?.tax?.country)}
          className={`${cls} border-emerald-200 bg-emerald-50 text-emerald-700 hover:border-emerald-400`}>
          <MessageCircle size={14} /> WhatsApp
        </button>
      </div>
    </div>
  );
}

export default function ClientMessageSection() {
  const { toast } = useToast();
  const { formatMoney, eventConfigs } = useSettings();
  const [offer, setOffer] = useState(null);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false), [enviado, setEnviado] = useState(0);
  const [company, setCompany] = useState({ name: "", phone: "" });
  const area = useRef(null);

  const load = (o) => {
    const t = o.message || DEFAULT_MESSAGE;
    setOffer(o); setText(t); setSaved(t);
    setCompany({ name: o.company_name || "", phone: o.company_phone || "" });
  };
  useEffect(() => {
    getOfferSettings().then(load)
      .catch(() => { setOffer({}); setText(DEFAULT_MESSAGE); setSaved(DEFAULT_MESSAGE); });
  }, []);

  // El impuesto se guarda en otra sección de esta misma página: la vista previa se pone al día
  useEffect(() => {
    const onTax = (e) => setOffer((o) => ({ ...o, tax: e.detail }));
    window.addEventListener("cp-tax-saved", onTax);
    return () => window.removeEventListener("cp-tax-saved", onTax);
  }, []);

  // Inserta el dato donde está el cursor
  const insert = (key) => {
    const el = area.current; const tag = `{${key}}`;
    const a = el?.selectionStart ?? text.length; const b = el?.selectionEnd ?? a;
    setText(text.slice(0, a) + tag + text.slice(b));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(a + tag.length, a + tag.length); });
  };
  const save = async () => {
    setSaving(true);
    try {
      // el texto de fábrica se guarda vacío: así recibe las mejoras de versiones nuevas
      const clean = text.trim();
      load(await saveOfferSettings({
        message: clean === DEFAULT_MESSAGE ? "" : clean, company_name: company.name, company_phone: company.phone,
      }));
      setEnviado((n) => n + 1);
      toast({ title: "Mensaje guardado", description: "Ya lo usan los botones Copiar mensaje y WhatsApp." });
    } catch (e) {
      toast({ title: "No se pudo guardar", description: apiMsg(e), variant: "destructive" });
    } finally { setSaving(false); }
  };

  const tax = offer?.tax?.enabled ? offer.tax : { rate: 0 };
  const sample = {
    client_name: "Ana López", event_type: eventConfigs && getEventTypeList()[0], package_type: "Completo", event_date: `${new Date().getFullYear() + 1}-03-14`,
    event_time: "16:00", venue: "Salón Jardín Real", guests_count: 120,
    total_amount: addTax(1000, tax.rate), advance_paid: 300, tax_rate: tax.rate, tax_name: tax.name,
  };
  const preview = fillMessage(text, messageData(sample, { money: formatMoney, settings: { company_name: company.name, company_phone: company.phone }, includes: ["8 horas de cobertura", "Álbum impreso"] }));
  const dirty = text.trim() !== saved.trim() || company.name.trim() !== (offer?.company_name || "") || company.phone.trim() !== (offer?.company_phone || "");

  return (
    <Section icon={MessageCircle} title="Mensaje para el cliente" isNew id="mensaje-cliente" escena={offer && <EscenaMensaje usadas={MESSAGE_VARS.map(([k]) => k).filter((k) => text.includes(`{${k}}`))} guardado={enviado} />}
      desc="El texto que copias o mandas por WhatsApp para confirmar una reserva, a tu manera."
      keywords="mensaje whatsapp confirmacion cliente texto plantilla personalizar copiar enviar">
      {!offer ? <div className="h-32 rounded-2xl bg-white/40 animate-pulse" /> : (
        <div className="space-y-3" data-testid="client-message">
          <Ayuda>Escribe tu mensaje y toca un dato para insertarlo: se llena solo con cada reserva. Si a la reserva le falta
            un dato (por ejemplo, el lugar), esa parte no sale. Para <b>negrita</b> en WhatsApp usa *asteriscos*.</Ayuda>
          <div className="grid sm:grid-cols-2 gap-3">
            {[["name", "Tu empresa", "Nombre de tu empresa"], ["phone", "Tu teléfono", "Con código de país, ej. +593 99 123 4567"]].map(([k, label, ph]) => (
              <label key={k} className="text-[11px] font-bold text-slate-600">{label}
                <input value={company[k]} onChange={(e) => setCompany((c) => ({ ...c, [k]: e.target.value }))} placeholder={ph} maxLength={80} data-testid={`msg-company-${k}`}
                  className="block mt-1.5 w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-violet-300" />
              </label>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MESSAGE_VARS.map(([k, label]) => (
              <button key={k} type="button" onClick={() => insert(k)} data-testid={`msg-var-${k}`} title={`{${k}}`}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold border border-slate-200 bg-white text-slate-600 hover:border-violet-400 hover:text-violet-700">
                + {label}
              </button>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-3">
            <textarea ref={area} value={text} onChange={(e) => setText(e.target.value)} rows={16} maxLength={3000} data-testid="msg-template"
              aria-label="Texto del mensaje"
              className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 text-[13px] leading-relaxed text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-violet-300 resize-y" />
            <div className="wa-chat rounded-2xl p-3.5">
              <p className="text-[11px] font-bold text-slate-600 mb-2">Así le llega (datos de ejemplo)</p>
              <p className="wa-bubble ml-auto w-fit max-w-[95%] whitespace-pre-wrap wrap-break-word rounded-xl rounded-tr-sm px-3 py-2 text-[13px] leading-relaxed text-slate-800 shadow-xs" data-testid="msg-preview">{preview}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setText(DEFAULT_MESSAGE)} disabled={text === DEFAULT_MESSAGE} data-testid="msg-reset"
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-600 disabled:opacity-40">
              <RotateCcw size={14} /> Texto original
            </button>
            <button type="button" onClick={save} disabled={!dirty || saving || !text.trim()} data-testid="msg-save"
              className="ml-auto flex items-center gap-1.5 px-5 py-2.5 rounded-xl btn-primary text-white text-sm font-bold disabled:opacity-50">
              {saving ? <Loader2 size={15} className="animate-spin" /> : dirty ? <Save size={15} /> : <Check size={15} />} {dirty ? "Guardar mensaje" : "Guardado"}
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}
