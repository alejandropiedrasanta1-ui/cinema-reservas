// Impuesto y mensaje para el cliente (Ajustes). Se guardan en el servidor
// (/api/offer/settings), así viajan con la sincronización a la nube.
import { api } from "@/lib/api";
import { getEventTypeName } from "@/lib/eventConfig";

export const getOfferSettings = () => api.get("/offer/settings").then((r) => r.data);
export const saveOfferSettings = (patch) => api.put("/offer/settings", patch).then((r) => r.data);

// ── Impuesto ─────────────────────────────────────────────────────────────────
// Tasa general de cada país (consultadas en diciembre de 2026). Solo son un punto de partida:
// el usuario puede cambiar el % y el nombre. dial = código telefónico, para WhatsApp.
export const TAX_COUNTRIES = [
  { code: "AR", flag: "🇦🇷", country: "Argentina", name: "IVA", rate: 21, dial: "54" },
  { code: "BO", flag: "🇧🇴", country: "Bolivia", name: "IVA", rate: 13, dial: "591" },
  { code: "CL", flag: "🇨🇱", country: "Chile", name: "IVA", rate: 19, dial: "56" },
  { code: "CO", flag: "🇨🇴", country: "Colombia", name: "IVA", rate: 19, dial: "57" },
  { code: "CR", flag: "🇨🇷", country: "Costa Rica", name: "IVA", rate: 13, dial: "506" },
  { code: "EC", flag: "🇪🇨", country: "Ecuador", name: "IVA", rate: 15, dial: "593" },
  { code: "SV", flag: "🇸🇻", country: "El Salvador", name: "IVA", rate: 13, dial: "503" },
  { code: "ES", flag: "🇪🇸", country: "España", name: "IVA", rate: 21, dial: "34" },
  { code: "US", flag: "🇺🇸", country: "Estados Unidos", name: "Sales tax", rate: 0, dial: "1" },
  { code: "GT", flag: "🇬🇹", country: "Guatemala", name: "IVA", rate: 12, dial: "502" },
  { code: "HN", flag: "🇭🇳", country: "Honduras", name: "ISV", rate: 15, dial: "504" },
  { code: "MX", flag: "🇲🇽", country: "México", name: "IVA", rate: 16, dial: "52" },
  { code: "NI", flag: "🇳🇮", country: "Nicaragua", name: "IVA", rate: 15, dial: "505" },
  { code: "PA", flag: "🇵🇦", country: "Panamá", name: "ITBMS", rate: 7, dial: "507" },
  { code: "PY", flag: "🇵🇾", country: "Paraguay", name: "IVA", rate: 10, dial: "595" },
  { code: "PE", flag: "🇵🇪", country: "Perú", name: "IGV", rate: 18, dial: "51" },
  { code: "PR", flag: "🇵🇷", country: "Puerto Rico", name: "IVU", rate: 11.5, dial: "1" },
  { code: "DO", flag: "🇩🇴", country: "Rep. Dominicana", name: "ITBIS", rate: 18, dial: "1" },
  { code: "UY", flag: "🇺🇾", country: "Uruguay", name: "IVA", rate: 22, dial: "598" },
  { code: "VE", flag: "🇻🇪", country: "Venezuela", name: "IVA", rate: 16, dial: "58" },
];

const r2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/** Precio sin impuesto → total que paga el cliente. */
export const addTax = (base, rate) => r2((Number(base) || 0) * (1 + (Number(rate) || 0) / 100));

/** Total guardado (con impuesto) → { base, tax }. Igual que _tax_of en app.py. */
export function splitTax(total, rate) {
  const t = Number(total) || 0; const p = Number(rate) || 0;
  if (p <= 0) return { base: t, tax: 0 };
  const base = r2(t / (1 + p / 100));
  return { base, tax: r2(t - base) };
}

export const taxLabel = (name, rate) => `${name || "Impuesto"} ${Number(rate)} %`;

// ── Mensaje para el cliente ──────────────────────────────────────────────────
export const DEFAULT_MESSAGE = [
  "¡Hola {cliente}! Te confirmamos tu reserva:",
  "🎉 {evento} · Paquete {paquete}",
  "✨ Incluye: {incluye}",
  "📅 {fecha} a las {hora}",
  "📍 {lugar}",
  "",
  "💰 Total: {total}",
  "     {desglose}",
  "✅ Anticipo: {anticipo}",
  "🧾 Saldo pendiente: {saldo}",
  "",
  "¡Gracias por confiar en nosotros!",
  "{empresa}",
].join("\n");

export const MESSAGE_VARS = [
  ["cliente", "Nombre del cliente"], ["evento", "Tipo de evento"], ["paquete", "Paquete"],
  ["incluye", "Qué incluye el paquete"], ["fecha", "Fecha"], ["hora", "Hora"], ["lugar", "Lugar"],
  ["invitados", "Invitados"], ["total", "Total"], ["precio", "Precio sin impuesto"],
  ["impuesto", "Monto del impuesto"], ["desglose", "Precio + impuesto (solo sale si cobras impuesto)"], ["anticipo", "Anticipo"], ["saldo", "Saldo pendiente"],
  ["empresa", "Tu empresa"], ["telefono_empresa", "Tu teléfono"],
];
const KNOWN = new Set(MESSAGE_VARS.map(([k]) => k));

/**
 * Rellena la plantilla. Un dato vacío no deja huecos: se quita el trozo donde estaba
 * («· Paquete {paquete}», «a las {hora}») o el renglón entero si no queda ningún dato.
 */
export function fillMessage(template, data) {
  const val = (k) => String(data[k] ?? "").trim();
  const out = [];
  for (const line of String(template || DEFAULT_MESSAGE).split("\n")) {
    const vars = [...line.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).filter((k) => KNOWN.has(k));
    if (vars.length && vars.some((k) => !val(k))) {
      if (vars.every((k) => !val(k))) continue;
      // hay datos y huecos en el mismo renglón: fuera los trozos cuyo dato falta. Cada trozo
      // va del dato (o separador) anterior hasta su propio dato.
      let keep = ""; let from = 0;
      for (const m of line.matchAll(/\{(\w+)\}/g)) {
        const end = m.index + m[0].length;
        if (!KNOWN.has(m[1]) || val(m[1])) keep += line.slice(from, end);
        from = end;
      }
      out.push((keep + line.slice(from)).replace(/^[\s·,|-]+/, ""));
      continue;
    }
    out.push(line);
  }
  return out.join("\n")
    .replace(/\{(\w+)\}/g, (m, k) => (KNOWN.has(k) ? val(k) : m))
    .replace(/\n{3,}/g, "\n\n").trim();
}

const longDate = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  const s = new Date(y, m - 1, d).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return s.charAt(0).toUpperCase() + s.slice(1);
};
const time12 = (t) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(t || "");
  if (!m) return t || "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "a. m." : "p. m."}`;
};

/** Datos del mensaje a partir de una reserva guardada (total_amount ya lleva el impuesto). */
export function messageData(r, { money, settings = {}, includes = [] }) {
  const total = Number(r.total_amount) || 0; const adv = Number(r.advance_paid) || 0;
  const { base, tax } = splitTax(total, r.tax_rate);
  return {
    cliente: r.client_name, evento: getEventTypeName(r.event_type), paquete: r.package_type,
    incluye: includes.join(", "), fecha: longDate(r.event_date), hora: time12(r.event_time), lugar: r.venue,
    invitados: r.guests_count,
    precio: money(base), impuesto: tax ? money(tax) : "",
    desglose: tax ? `(${money(base)} + ${taxLabel(r.tax_name, r.tax_rate)}: ${money(tax)})` : "",
    total: money(total), anticipo: money(adv), saldo: money(Math.max(0, total - adv)),
    empresa: settings.company_name, telefono_empresa: settings.company_phone,
  };
}

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); } catch {
    const ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch { /* nada */ } ta.remove();
  }
}

/** Número para wa.me. Sin código de país usa el del país elegido en Impuesto; si no se sabe,
 *  devuelve "" y WhatsApp pregunta a qué contacto mandarlo. */
export function waNumber(phone, countryCode) {
  const raw = String(phone || "").trim(); const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (raw.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  const dial = TAX_COUNTRIES.find((c) => c.code === countryCode)?.dial;
  if (dial && digits.startsWith(dial) && digits.length >= dial.length + 8) return digits;
  if (digits.length >= 11) return digits;
  return dial ? dial + digits.replace(/^0+/, "") : "";
}

export const openWhatsApp = (phone, text, countryCode) =>
  window.open(`https://wa.me/${waNumber(phone, countryCode)}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
