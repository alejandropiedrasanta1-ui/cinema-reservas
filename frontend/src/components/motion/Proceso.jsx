// Algo que tarda (copiar, sincronizar, descargar): un dibujo en marcha y, si se sabe, su porcentaje.
import { dibujoDe } from "@/lib/avisos";
import Grafico from "./Grafico";

export default function Proceso({ tipo = "sincro", pct = null, texto, className = "" }) {
  const { color } = dibujoDe({ grafico: tipo }), sabe = typeof pct === "number" && pct >= 0;
  return (
    <div className={`proceso ${className}`} role={sabe ? "progressbar" : "status"} aria-label={texto} aria-valuemin={sabe ? 0 : undefined} aria-valuemax={sabe ? 100 : undefined} aria-valuenow={sabe ? Math.round(pct) : undefined} data-testid="proceso">
      <div className="proceso-dibujo" style={{ "--c": color, "--p": sabe ? pct : 0, "--gr-fondo": color }}><Grafico tipo={tipo} size={64} bucle /></div>
      {sabe ? <span className="proceso-num text-slate-900">{Math.round(pct)}%</span> : <span className="sr-only">{texto}</span>}
    </div>
  );
}
