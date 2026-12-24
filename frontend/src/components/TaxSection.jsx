// Ajustes › Impuesto: país, nombre y % que se suma al precio de las reservas (lib/offer.js).
import { useEffect, useState } from "react";
import { Check, Loader2, Percent, Save } from "lucide-react";
import { Section } from "@/components/appearance/SectionShell";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { apiMsg } from "@/lib/apiMsg";
import { TAX_COUNTRIES, addTax, getOfferSettings, saveOfferSettings, taxLabel } from "@/lib/offer";

const field = "block mt-1.5 w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-violet-300";

export default function TaxSection() {
  const { toast } = useToast();
  const { formatMoney } = useSettings();
  const [tax, setTax] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getOfferSettings().then((o) => setTax(o.tax)).catch(() => setTax({ enabled: false, rate: 0, name: "IVA", country: "" }));
  }, []);

  const upd = (patch) => { setTax((t) => ({ ...t, ...patch })); setDirty(true); };
  const pickCountry = (code) => {
    const c = TAX_COUNTRIES.find((x) => x.code === code);
    upd(c ? { country: code, name: c.name, rate: c.rate, enabled: c.rate > 0 } : { country: "" });
  };
  const save = async () => {
    setSaving(true);
    try {
      const o = await saveOfferSettings({ tax: { ...tax, rate: Number(tax.rate) || 0 } });
      setTax(o.tax); setDirty(false);
      window.dispatchEvent(new CustomEvent("cp-tax-saved", { detail: o.tax }));   // la vista previa del mensaje lo usa
      toast({ title: "Impuesto guardado", description: o.tax.enabled ? `Las reservas nuevas suman ${taxLabel(o.tax.name, o.tax.rate)}.` : "Las reservas nuevas no suman impuesto solas." });
    } catch (e) {
      toast({ title: "No se pudo guardar", description: apiMsg(e), variant: "destructive" });
    } finally { setSaving(false); }
  };
  const rate = Number(tax?.rate) || 0;

  return (
    <Section icon={Percent} title="Impuesto" isNew id="impuesto"
      desc="Suma el IVA (o el impuesto de tu país) al precio de cada reserva."
      keywords="impuesto iva isv igv itbis itbms porcentaje pais tax precio factura"
      badge={tax?.enabled && !dirty && (
        <span className="text-[10px] font-black px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700" data-testid="tax-badge">{taxLabel(tax.name, tax.rate)}</span>
      )}>
      {!tax ? <div className="h-24 rounded-2xl bg-white/40 animate-pulse" /> : (
        <div className="space-y-4" data-testid="tax-settings">
          <div className="grid sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-3">
            <label className="text-[11px] font-bold text-slate-600">País
              <select value={tax.country} onChange={(e) => pickCountry(e.target.value)} data-testid="tax-country" className={`${field} flag-emoji`}>
                <option value="">Otro / a mano</option>
                {TAX_COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.country}{c.rate ? ` · ${c.name} ${c.rate} %` : ""}</option>)}
              </select>
            </label>
            <label className="text-[11px] font-bold text-slate-600">Nombre
              <input value={tax.name} onChange={(e) => upd({ name: e.target.value })} maxLength={20} placeholder="IVA" data-testid="tax-name" className={field} />
            </label>
            <label className="text-[11px] font-bold text-slate-600">Porcentaje
              <input type="number" min="0" max="100" step="0.01" value={tax.rate} onChange={(e) => upd({ rate: e.target.value })} data-testid="tax-rate" className={field} />
            </label>
          </div>
          <label className="flex items-start gap-2.5 text-sm font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" className="mt-0.5 w-4 h-4 accent-violet-600" checked={!!tax.enabled} disabled={!rate} data-testid="tax-enabled"
              onChange={(e) => upd({ enabled: e.target.checked })} />
            <span>Sumarlo solo en las reservas nuevas
              <span className="block text-[11px] font-medium text-slate-500">En cada reserva lo puedes quitar o poner con un toque. Las que ya tienes no cambian.</span>
            </span>
          </label>
          {rate > 0 && (
            <p className="rounded-2xl bg-white/70 border border-white px-4 py-3 text-xs font-semibold text-slate-600 tabular-nums" data-testid="tax-example">
              Ejemplo: precio {formatMoney(500)} + {taxLabel(tax.name, rate)} = <b className="text-slate-900">{formatMoney(addTax(500, rate))}</b> a cobrar
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex-1 min-w-[220px] text-[11px] text-slate-500">
              Los porcentajes son la tasa general de cada país y pueden cambiar: confírmalos con tu contador.
              El impuesto se cobra al cliente pero no se cuenta en tu ganancia.
            </p>
            <button type="button" onClick={save} disabled={!dirty || saving} data-testid="tax-save"
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl btn-primary text-white text-sm font-bold disabled:opacity-50">
              {saving ? <Loader2 size={15} className="animate-spin" /> : dirty ? <Save size={15} /> : <Check size={15} />} {dirty ? "Guardar impuesto" : "Guardado"}
            </button>
          </div>
        </div>
      )}
    </Section>
  );
}
