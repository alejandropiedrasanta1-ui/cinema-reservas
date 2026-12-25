// Un segundo de celebración en el centro al reservar, cobrar o hacer una copia. No tapa clics ni se lee en voz
// alta: el aviso normal ya lo dice para los lectores de pantalla.
import { useEffect, useState } from "react";
import { useSettings } from "@/context/SettingsContext";
import { MOMENTO } from "@/hooks/use-toast";
import Grafico from "./Grafico";

export default function Momento() {
  const es = useSettings().language !== "en", [m, setM] = useState(null);
  useEffect(() => {
    let id = 0;
    const on = (e) => { clearTimeout(id); setM({ ...e.detail, n: Date.now() }); id = setTimeout(() => setM(null), 1700); };
    window.addEventListener(MOMENTO, on);
    return () => { clearTimeout(id); window.removeEventListener(MOMENTO, on); };
  }, []);
  if (!m) return null;
  return <div className="momento" aria-hidden="true" key={m.n} style={{ "--c": m.color, "--gr-fondo": m.color }} data-testid="momento"><div><Grafico tipo={m.tipo} size={112} /></div><p>{es ? m.texto : m.en}</p></div>;
}
