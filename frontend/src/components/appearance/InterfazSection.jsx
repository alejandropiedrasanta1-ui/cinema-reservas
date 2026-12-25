// Apariencia › Interfaz: una pantalla grande pasa los videos de todas, una tras otra; al señalar una miniatura
// la pantalla se abre desde ella, y al pulsarla la app entera se cambia a esa.
import "./interfaz.css";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, LayoutTemplate } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { ToastAction } from "@/components/ui/toast";
import { INTERFACES } from "@/interfaces/catalogo";

function ClasicaMini() {
  return (
    <span className="absolute inset-0 flex gap-[5%] p-[6%]" style={{ background: "linear-gradient(130deg,#dfe3fb,#eef6fb 45%,#fbe6f1)" }}>
      <span className="w-[20%] rounded-xl shadow-md flex flex-col gap-[6%] p-[4%]" style={{ background: "#fffffff2" }}>
        {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-[9%] rounded-md" style={{ background: i ? "#e2e6f3" : "linear-gradient(90deg,#6366f1,#a855f7)" }} />)}
      </span>
      <span className="flex-1 flex flex-col gap-[6%]">
        <span className="h-[46%] rounded-xl shadow-md" style={{ background: "linear-gradient(120deg,#2b1240,#4722a8 60%,#6d2a7a)" }} />
        {[0, 1].map((i) => <span key={i} className="flex-1 rounded-xl shadow-sm" style={{ background: "#ffffffd9" }} />)}
      </span>
    </span>
  );
}

// Las totales dibujan todas las páginas; las otras, la agenda, el equipo y las metas
const GRUPOS = [["Rediseño total", "Full redesign", (i) => i.total], ["De siempre", "The usual ones", (i) => !i.total]];
const ORDEN = GRUPOS.flatMap(([, , hay]) => INTERFACES.filter(hay));
const quieta = () => document.documentElement.dataset.animations === "false" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Pantalla({ i, desde, sigue }) {
  const caja = useRef(null), video = useRef(null), [antes, setAntes] = useState(null), ultima = useRef(i);
  if (ultima.current !== i) { setAntes(ultima.current); ultima.current = i; }
  // solo corre a la vista; al acabar pasa a la siguiente
  useEffect(() => {
    let aLaVista = false; const v = video.current;
    const pon = () => { if (!v) return; if (aLaVista && !document.hidden && !quieta()) v.play().catch(() => {}); else v.pause(); };
    const o = new IntersectionObserver(([e]) => { aLaVista = e.isIntersecting; pon(); }, { threshold: 0.3 });
    o.observe(caja.current); document.addEventListener("visibilitychange", pon);
    const t = v || quieta() ? 0 : setInterval(() => { if (aLaVista && !document.hidden) sigue(); }, 4000);
    return () => { o.disconnect(); document.removeEventListener("visibilitychange", pon); clearInterval(t); };
  }, [i, sigue]);
  return (
    <div ref={caja} className="cartel-pantalla" aria-hidden="true">
      {antes && (antes.foto ? <img src={antes.foto} alt="" /> : <ClasicaMini />)}
      <div key={i.id} className="cartel-abre" style={{ "--x": `${desde[0]}%`, "--y": `${desde[1]}%` }}>
        {i.video ? <video ref={video} src={i.video} poster={i.foto} muted playsInline preload="auto" tabIndex={-1} onEnded={sigue} /> : <ClasicaMini />}
      </div>
    </div>
  );
}

export default function InterfazSection() {
  const { interfaz, changeInterfaz, language } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();
  const es = language !== "en";
  const [foco, setFoco] = useState(interfaz), [desde, setDesde] = useState([50, 100]), señala = useRef(false), cartel = useRef(null);
  const i = ORDEN.find((x) => x.id === foco) || ORDEN[0], puesta = i.id === interfaz;
  const sigue = useCallback(() => {
    setDesde([100, 50]);
    // mientras se señala una, se repite esa; si no, pasa la siguiente
    if (señala.current) { const v = cartel.current?.querySelector("video"); if (v) { v.currentTime = 0; v.play().catch(() => {}); } return; }
    setFoco((f) => ORDEN[(ORDEN.findIndex((x) => x.id === f) + 1) % ORDEN.length].id);
  }, []);
  const mira = (e, x) => {
    señala.current = true; if (x.id === foco) return;
    const p = cartel.current.querySelector(".cartel-pantalla").getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect();
    setDesde([Math.max(0, Math.min(100, ((b.left + b.width / 2 - p.left) / p.width) * 100)), Math.max(0, Math.min(100, ((b.top + b.height / 2 - p.top) / p.height) * 100))]); setFoco(x.id);
  };
  const pick = (x) => {
    if (x.id === interfaz) { navigate("/dashboard"); return; }
    setFoco(x.id); changeInterfaz(x.id);
    toast({ title: es ? `Interfaz «${x.name}» puesta` : `“${x.en}” interface applied`,
            action: <ToastAction altText={es ? "Verla" : "See it"} onClick={() => navigate("/dashboard")}>{es ? "Verla" : "See it"}</ToastAction> });
  };
  return (
    <section ref={cartel} className="cartel rounded-[28px] bg-white shadow-lg p-4 sm:p-6" data-testid="interfaces" id="interfaz" onMouseLeave={() => { señala.current = false; }}>
      <div className="flex items-center gap-3 mb-4">
        <span className="w-10 h-10 rounded-2xl btn-primary text-white grid place-items-center shrink-0"><LayoutTemplate size={18} /></span>
        <h2 className="text-lg font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>{es ? "Interfaz" : "Interface"}</h2>
      </div>
      <Pantalla i={i} desde={desde} sigue={sigue} />
      <div className="cartel-pie">
        <p key={i.id} className="cartel-nombre text-slate-900"><span>{es ? i.name : i.en}</span></p>
        <button type="button" onClick={() => pick(i)} className="btn-primary text-white rounded-2xl" data-testid="interfaz-usar">{puesta ? (es ? "Verla" : "See it") : (es ? "Usar esta" : "Use this one")}<ArrowRight size={17} /></button>
      </div>
      <div className="cartel-tiras" role="radiogroup" aria-label={es ? "Interfaz de la app" : "App interface"}>
        {GRUPOS.map(([nombre, en, hay]) => (
          <div key={en}>
            <h3 className="text-sm font-bold text-slate-500">{es ? nombre : en}</h3>
            <div>{ORDEN.filter(hay).map((x, n) => (
              <button key={x.id} type="button" role="radio" aria-checked={interfaz === x.id} data-foco={foco === x.id || undefined} data-testid={`interfaz-${x.id}`} title={es ? x.desc : x.descEn} style={{ "--r": `${n * 0.035}s` }}
                onClick={() => pick(x)} onMouseEnter={(e) => mira(e, x)} onFocus={(e) => mira(e, x)} onBlur={() => { señala.current = false; }}>
                <span className="cartel-mini">{x.foto ? <img src={x.foto} alt="" loading="lazy" decoding="async" /> : <ClasicaMini />}{interfaz === x.id && <i className="btn-primary text-white"><Check size={15} strokeWidth={3.5} /></i>}</span>
                <span className="text-slate-900">{es ? x.name : x.en}</span>
              </button>
            ))}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
