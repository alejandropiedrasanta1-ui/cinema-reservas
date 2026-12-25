// Apariencia › Interfaz: cambia la app entera, no solo los colores. Cada tarjeta enseña su video al
// pasar el ratón (o con el teclado) y se puede probar y volver cuando se quiera.
import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Check, LayoutTemplate } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { INTERFACES } from "@/interfaces/catalogo";

function ClasicaMini() {
  return (
    <span className="absolute inset-0 flex gap-[5%] p-[6%]" style={{ background: "linear-gradient(130deg,#dfe3fb,#eef6fb 45%,#fbe6f1)" }}>
      <span className="w-[20%] rounded-xl shadow-md flex flex-col gap-[6%] p-[4%]" style={{ background: "#fffffff2" }}>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-[9%] rounded-md" style={{ background: i ? "#e2e6f3" : "linear-gradient(90deg,var(--t-from),var(--t-to))" }} />)}
      </span>
      <span className="flex-1 flex flex-col gap-[6%]">
        <span className="h-[46%] rounded-xl shadow-md" style={{ background: "linear-gradient(120deg,#2b1240,#4722a8 60%,#6d2a7a)" }} />
        {[0, 1].map((i) => <span key={i} className="flex-1 rounded-xl shadow-sm" style={{ background: "#ffffffd9" }} />)}
      </span>
    </span>
  );
}

function Tarjeta({ i, on, es, onPick }) {
  const video = useRef(null);
  const play = () => { if (document.documentElement.dataset.animations !== "false") video.current?.play().catch(() => {}); };
  const stop = () => { const v = video.current; if (v) { v.pause(); v.currentTime = 0; v.load(); } };      // load(): vuelve a la foto
  return (
    <button type="button" role="radio" aria-checked={on} data-testid={`interfaz-${i.id}`} title={es ? i.desc : i.descEn} onClick={() => onPick(i)}
      onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}
      className={`flex flex-col justify-start text-left rounded-3xl p-2 transition-[box-shadow,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--t-from) ${on ? "bg-slate-50 shadow-[0_0_0_2.5px_var(--t-from)]" : "hover:bg-slate-50 shadow-[0_0_0_1px_rgb(15_23_42/0.08)]"}`}>
      <span className="block relative w-full overflow-hidden rounded-2xl bg-slate-200" style={{ aspectRatio: "16 / 9" }} aria-hidden="true">
        {i.video ? <video ref={video} src={i.video} poster={i.foto} muted loop playsInline preload="none" tabIndex={-1} className="absolute inset-0 w-full h-full object-cover" /> : <ClasicaMini />}
      </span>
      <span className="block px-1.5 pt-2.5 pb-1">
        <span className="flex items-center gap-1.5 text-sm font-black text-slate-900">{es ? i.name : i.en}{on && <Check size={15} strokeWidth={3} className="text-(--t-from)" />}</span>
      </span>
    </button>
  );
}

export default function InterfazSection() {
  const { interfaz, changeInterfaz, language } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();
  const es = language !== "en";
  const pick = (i) => {
    if (i.id === interfaz) { navigate("/dashboard"); return; }
    changeInterfaz(i.id);
    toast({ title: es ? `Interfaz «${i.name}» puesta` : `“${i.en}” interface applied`,
            action: <ToastAction altText={es ? "Verla" : "See it"} onClick={() => navigate("/dashboard")}>{es ? "Verla" : "See it"}</ToastAction> });
  };
  return (
    <section className="rounded-[28px] bg-white shadow-lg p-5 sm:p-6" data-testid="interfaces" id="interfaz">
      <div className="flex items-center gap-3 mb-5">
        <span className="w-10 h-10 rounded-2xl btn-primary text-white grid place-items-center shrink-0"><LayoutTemplate size={18} /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>{es ? "Interfaz" : "Interface"}</h2>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4" role="radiogroup" aria-label={es ? "Interfaz de la app" : "App interface"}>
        {INTERFACES.map((i) => <Tarjeta key={i.id} i={i} on={interfaz === i.id} es={es} onPick={pick} />)}
      </div>
    </section>
  );
}
