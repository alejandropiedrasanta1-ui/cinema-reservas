// Prueba gratis (3 días, los cuenta el servidor): al abrir la app se recuerda un momento cuándo termina;
// al terminar se pide la licencia encima de lo que hubiera en pantalla, sin tocar ni perder nada.
import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, KeyRound, Loader2, X } from "lucide-react";
import { activateLicense, getPrueba } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { useSettings } from "@/context/SettingsContext";
import { toast } from "@/hooks/use-toast";

const EN_LA_PC = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
export const LICENCIA_CAMBIO = "cp:licencia";       // la clave se activó desde otra parte de la app
const BOTON = "inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold";

/** «hoy a las 4:30 p. m.», «mañana a las…» o «el domingo 27 de diciembre a las…» */
export function cuandoTermina(fin, es, ahora = new Date()) {
  const f = new Date(fin), loc = es ? "es-GT" : "en-US", hora = f.toLocaleTimeString(loc, { hour: "numeric", minute: "2-digit" });
  const dias = Math.round((new Date(f).setHours(0, 0, 0, 0) - new Date(ahora).setHours(0, 0, 0, 0)) / 86400000);
  const dia = dias <= 0 ? (es ? "hoy" : "today") : dias === 1 ? (es ? "mañana" : "tomorrow")
    : (es ? "el " : "on ") + f.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" }).replace(",", "");
  return `${dia} ${es ? (/^1:/.test(hora) ? "a la" : "a las") : "at"} ${hora}`.replace(/\.$/, "");      // «p. m.» ya trae el punto de la frase
}

/** Lo que queda, en dos palabras: «3 días», «5 h», «20 min». */
export function queda(fin, es, ahora = Date.now()) {
  const h = Math.max(0, fin - ahora) / 3600000, d = Math.ceil(h / 24 - 0.02);
  if (h > 24) return `${d} ${es ? (d === 1 ? "día" : "días") : d === 1 ? "day" : "days"}`;
  return h >= 1 ? `${Math.ceil(h)} h` : `${Math.max(1, Math.ceil(h * 60))} min`;
}

/** Campo para escribir la clave. Avisa con onActivada cuando el servidor de licencias la acepta. */
export function LicenciaForm({ es, comprar, whatsapp, onActivada }) {
  const [clave, setClave] = useState(""), [ocupado, setOcupado] = useState(false), [error, setError] = useState("");
  const campo = useRef(null);
  const activar = async (e) => {
    e.preventDefault();
    if (ocupado) return;
    if (!clave.trim()) { setError(es ? "Escribe o pega tu clave de licencia." : "Type or paste your license key."); campo.current?.focus(); return; }
    setOcupado(true); setError("");
    try {
      const r = await activateLicense(clave.trim());
      if (r.ok) { toast({ title: es ? r.message : "License activated. Thank you for your purchase!" }); window.dispatchEvent(new Event(LICENCIA_CAMBIO)); onActivada?.(); return; }
      setError(r.message);
    } catch (x) { setError(apiMsg(x, es ? "No se pudo activar la licencia." : "Could not activate the license.")); }
    finally { setOcupado(false); }
    campo.current?.focus();
  };
  return (
    <div className="space-y-5">
      {EN_LA_PC ? (
        <form onSubmit={activar} noValidate>
          <label htmlFor="licencia-clave" className="block text-sm font-semibold text-slate-700">{es ? "Clave de licencia" : "License key"}</label>
          <input id="licencia-clave" ref={campo} value={clave} onChange={(e) => { setClave(e.target.value.toUpperCase()); setError(""); }} disabled={ocupado}
            placeholder="CR-XXXX-XXXX-XXXX-XXXX" spellCheck={false} autoComplete="off" aria-invalid={!!error} aria-describedby={error ? "licencia-error" : undefined} data-testid="licencia-clave"
            className="mt-2 w-full px-4 py-3 rounded-2xl bg-white border border-slate-300 text-slate-900 text-base tracking-wide disabled:opacity-60" />
          {error && <p id="licencia-error" role="alert" data-testid="licencia-error" className="mt-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={ocupado} data-testid="licencia-activar" className={`${BOTON} btn-primary text-white mt-3 w-full disabled:opacity-60`}>
            {ocupado ? <><Loader2 size={16} className="animate-spin" /> {es ? "Verificando…" : "Checking…"}</> : <><KeyRound size={16} /> {es ? "Activar licencia" : "Activate license"}</>}
          </button>
        </form>
      ) : <p className="text-sm text-slate-700">{es ? "Escribe la licencia en la computadora donde está instalada Cinema Reservas." : "Enter the license on the computer where Cinema Reservas is installed."}</p>}
      <div className="pt-5 border-t border-slate-200">
        <div className="mt-3 flex flex-wrap gap-2">
          <a href={comprar} target="_blank" rel="noreferrer" data-testid="licencia-comprar" className={`${BOTON} flex-1 whitespace-nowrap bg-white border border-slate-300 text-slate-800 hover:border-slate-500`}><ExternalLink size={16} /> {es ? "Comprar licencia" : "Buy a license"}</a>
          <a href={whatsapp} target="_blank" rel="noreferrer" className={`${BOTON} whitespace-nowrap text-slate-700 hover:text-slate-900`}>{es ? "WhatsApp" : "WhatsApp"}</a>
        </div>
      </div>
    </div>
  );
}

function Ventana({ datos, es, cerrar }) {
  const caja = useRef(null), fija = datos.termino;
  useEffect(() => {
    const d = caja.current, solo = (e) => e.stopPropagation();      // las teclas no llegan a lo de atrás: Escape cerraría un formulario a medio llenar
    d.addEventListener("keydown", solo);
    if (!d.open) d.showModal();
    d.querySelector("input")?.focus();
    return () => { d.removeEventListener("keydown", solo); d.close(); };
  }, []);
  // Escape la cierra solo durante la prueba; al terminar vuelve a su sitio (Chrome deja cerrar con el segundo Escape)
  const alCerrar = () => { if (fija) caja.current?.showModal(); else cerrar(); };
  const vencida = fija && /^Tu prueba gratis/.test(datos.motivo || "");
  return (
    <dialog ref={caja} onClose={alCerrar} onCancel={(e) => { if (fija) e.preventDefault(); }} aria-labelledby="prueba-titulo" data-testid="prueba-ventana"
      className="prueba-ventana m-auto w-[min(30rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-auto rounded-3xl bg-white p-7 sm:p-8 text-slate-800">
      <div className="flex items-start justify-between gap-4">
        <h2 id="prueba-titulo" className="text-2xl font-bold tracking-tight text-slate-900">
          {!fija ? (es ? "Activa tu licencia" : "Activate your license") : vencida ? (es ? "Se acabó la prueba" : "Your trial is over") : (es ? "Escribe tu licencia para seguir" : "Enter your license to continue")}
        </h2>
        {!fija && <button type="button" onClick={() => caja.current.close()} aria-label={es ? "Cerrar" : "Close"} className="-mr-2 -mt-1 p-2 rounded-full text-slate-500 hover:text-slate-900"><X size={20} /></button>}
      </div>
      <p className="mt-2 mb-6 text-base text-slate-600">
        {!fija ? (es ? `Prueba gratis hasta ${cuandoTermina(datos.fin, es)}.` : `Free trial until ${cuandoTermina(datos.fin, es)}.`)
          : vencida || !es ? (es ? "Tus reservas siguen aquí." : "Your bookings are still here.") : datos.motivo}
      </p>
      <LicenciaForm es={es} comprar={datos.comprar} whatsapp={datos.whatsapp} onActivada={cerrar} />
    </dialog>
  );
}

export default function Prueba() {
  const { language, showTour } = useSettings(), es = language !== "en";
  const [datos, setDatos] = useState(null), [aviso, setAviso] = useState(false), [abierta, setAbierta] = useState(false);
  const ultima = useRef(0);
  const mirar = useCallback(async () => {
    ultima.current = Date.now();
    try { const d = await getPrueba(); setDatos(d?.prueba ? { ...d, fin: Date.now() + d.segundos * 1000 } : null); return d; } catch { return null; }   // sin respuesta: se queda como estaba
  }, []);

  useEffect(() => {
    const id = setTimeout(async () => {
      const d = await mirar();
      let visto = false; try { visto = !!sessionStorage.getItem("prueba_avisada"); sessionStorage.setItem("prueba_avisada", "1"); } catch { /* sin almacenamiento: se avisa igual */ }
      if (d?.prueba && !d.termino && !visto) setAviso(true);
    }, 2500);                                         // después de cargar los datos, para no competir con ellos
    window.addEventListener(LICENCIA_CAMBIO, mirar);
    return () => { clearTimeout(id); window.removeEventListener(LICENCIA_CAMBIO, mirar); };
  }, [mirar]);

  // Solo durante la prueba: avisar en el momento justo en que termina, aunque la PC haya estado suspendida
  const enPrueba = !!datos && !datos.termino, fin = datos?.fin;
  useEffect(() => {
    if (!enPrueba) return undefined;
    const id = setTimeout(mirar, Math.max(1000, fin - Date.now() + 1500));
    const foco = () => { if (Date.now() >= fin || Date.now() - ultima.current > 600000) mirar(); };
    window.addEventListener("focus", foco);
    return () => { clearTimeout(id); window.removeEventListener("focus", foco); };
  }, [enPrueba, fin, mirar]);

  // El aviso se va solo a los 12 segundos, salvo que lo estén mirando con el ratón o el teclado
  const pildora = useRef(null);
  useEffect(() => {
    if (!aviso) return undefined;
    const id = setInterval(() => { if (!pildora.current?.matches(":hover, :focus-within")) setAviso(false); }, 12000);
    return () => clearInterval(id);
  }, [aviso]);

  if (!datos) return null;
  if (datos.termino || abierta) return <Ventana key={datos.termino ? "fin" : "antes"} datos={datos} es={es} cerrar={() => { setAbierta(false); mirar(); }} />;
  if (!aviso || showTour) return null;
  return (
    <div ref={pildora} role="status" data-testid="prueba-aviso" className="prueba-aviso fixed bottom-5 left-1/2 z-250 flex items-center gap-1 w-max max-w-[calc(100vw-2rem)] rounded-2xl bg-slate-900 text-white py-2 pl-3 pr-2 text-sm">
      <svg viewBox="0 0 36 36" className="prueba-anillo" aria-hidden="true"><circle cx="18" cy="18" r="14" /><circle cx="18" cy="18" r="14" pathLength="1" style={{ "--q": Math.min(1, Math.max(0.03, (fin - Date.now()) / 259200000)) }} /></svg>
      <span className="mx-2 whitespace-nowrap" title={cuandoTermina(fin, es)}>{es ? "Prueba" : "Trial"} · <b>{queda(fin, es)}</b></span>
      <button type="button" data-testid="prueba-escribir" onClick={() => { setAviso(false); setAbierta(true); }} className="px-3 py-2 rounded-xl font-bold whitespace-nowrap bg-white/15 hover:bg-white/25">{es ? "Activar" : "Activate"}</button>
      <button type="button" onClick={() => setAviso(false)} aria-label={es ? "Cerrar aviso" : "Dismiss"} className="p-2 rounded-xl hover:bg-white/15"><X size={18} /></button>
    </div>
  );
}
