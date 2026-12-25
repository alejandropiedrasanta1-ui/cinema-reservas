// Las explicaciones existen, pero no estorban: se guardan detrás de un «?».
// Dentro de una tarjeta (Section) las enseña el «?» de su título; suelta, trae su propio botón.
import { createContext, useContext, useEffect, useState } from "react";
import { useSettings } from "@/context/SettingsContext";

export const AyudaContext = createContext(null);      // { ver, registra } lo pone la tarjeta

export function BotonAyuda({ ver, onClick, className = "" }) {
  const es = useSettings().language !== "en";
  return (
    <button type="button" onClick={(e) => { e.stopPropagation(); onClick(); }} aria-expanded={ver} aria-label={es ? "Ayuda" : "Help"} title={es ? "Ayuda" : "Help"} data-testid="ayuda"
      className={`shrink-0 w-7 h-7 rounded-full text-sm font-black inline-flex items-center justify-center border transition-colors ${ver ? "bg-slate-900 text-white border-slate-900" : "bg-white/60 text-slate-600 border-slate-300 hover:border-slate-500"} ${className}`}>?</button>
  );
}
export default function Ayuda({ children, className = "" }) {
  const tarjeta = useContext(AyudaContext), [abierta, setAbierta] = useState(false), registra = tarjeta?.registra;
  useEffect(() => registra?.(), [registra]);
  if (tarjeta) return tarjeta.ver ? <p className={`text-xs leading-relaxed text-slate-600 ${className}`}>{children}</p> : null;
  return <span className={`inline-flex items-start gap-2 ${className}`}><BotonAyuda ver={abierta} onClick={() => setAbierta((v) => !v)} />{abierta && <span className="text-xs leading-relaxed text-slate-600 pt-1.5">{children}</span>}</span>;
}
