import { EscenaExportar } from "@/components/motion/escenas/Datos";
import Ayuda from "@/components/motion/Ayuda";
import { useRef, useState } from "react";
import { FileSpreadsheet, FileText, Loader2, Upload } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSettings } from "@/context/SettingsContext";
import { exportReservationsXlsx, getReservations, importReservationsCsv } from "@/lib/api";
import { getOfferSettings } from "@/lib/offer";
import { apiMsg, localDate } from "@/lib/apiMsg";

/** Crea los PDF con el logo y diseño de Apariencia, el nombre del negocio y los estados del cliente. */
export function usePdf() {
  const { pdfTheme, usePdfLogo, useCustomPdfLogo, pdfLogoUrl, logoUrl, formatMoney, tr } = useSettings();
  const make = async (kind, data) => {
    const logo = usePdfLogo ? ((useCustomPdfLogo && pdfLogoUrl) || logoUrl || undefined) : null;
    const [lib, offer] = await Promise.all([import("@/lib/generatePDF"), getOfferSettings().catch(() => ({}))]);
    const opts = { company: offer.company_name, statusLabel: (s) => tr.statuses?.[s] };
    return (kind === "all" ? lib.generateAllReservationsPDF : lib.generateReservationPDF)(data, formatMoney, logo, pdfTheme, opts);
  };
  return make;
}

const BTN = "inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-slate-700 text-xs font-black hover:border-slate-300 disabled:opacity-60";

export default function ExportCard({ onImported }) {
  const { toast } = useToast();
  const makePdf = usePdf();
  const [busy, setBusy] = useState("");
  const [result, setResult] = useState(null);      // resumen de la última importación
  const fileRef = useRef(null);

  const run = async (name, failMsg, fn) => {
    setBusy(name);
    try { await fn(); } catch (e) { toast({ title: apiMsg(e, failMsg), variant: "destructive" }); }
    finally { setBusy(""); }
  };

  const excel = () => run("xlsx", "No se pudo crear el Excel", async () => {
    const url = URL.createObjectURL(await exportReservationsXlsx());
    const a = document.createElement("a");
    a.href = url; a.download = `reservas_${localDate()}.xlsx`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    toast({ title: "Excel descargado" });
  });

  const pdf = () => run("pdf", "No se pudo crear el PDF", async () => {
    const list = await getReservations();
    if (!list.length) { toast({ title: "No hay reservas para exportar" }); return; }
    await makePdf("all", list);
    toast({ title: `PDF descargado: ${list.length} reservas` });
  });

  const csv = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    run("csv", "No se pudo importar el archivo", async () => {
      const r = await importReservationsCsv(file);
      setResult(r);
      if (r.imported) onImported?.();
    });
  };

  const icon = (name, Icon) => (busy === name ? <Loader2 size={13} className="animate-spin" /> : <Icon size={13} />);
  return (
    <div className="rounded-[28px] border border-slate-200/70 bg-white p-6" data-testid="db-export">
      <EscenaExportar haciendo={busy} />
      <div className="flex flex-col lg:flex-row lg:items-center gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[17px] font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>Exportar e importar reservas</p>
          <Ayuda>Para importar, guarda tu hoja como CSV con las columnas Nombre, Tipo, Fecha, Total y Anticipo.</Ayuda>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button type="button" onClick={excel} disabled={!!busy} data-testid="export-xlsx" className={BTN}>{icon("xlsx", FileSpreadsheet)} Excel</button>
          <button type="button" onClick={pdf} disabled={!!busy} data-testid="export-pdf" className={BTN}>{icon("pdf", FileText)} PDF</button>
          <button type="button" onClick={() => fileRef.current?.click()} disabled={!!busy} data-testid="import-csv" className={BTN}>{icon("csv", Upload)} Importar CSV</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={csv} data-testid="import-csv-file" />
        </div>
      </div>
      {result && (
        <div role="status" data-testid="import-result" className="mt-4 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-600">
          <p className="font-black text-slate-800">{result.imported} {result.imported === 1 ? "reserva importada" : "reservas importadas"}</p>
          {result.duplicates > 0 && <p className="mt-0.5">{result.duplicates === 1 ? "1 ya estaba" : `${result.duplicates} ya estaban`} en la app y no se repitió.</p>}
          {result.errors?.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">{result.errors.map((x, i) => <li key={i}>{x}</li>)}</ul>
          )}
        </div>
      )}
    </div>
  );
}
