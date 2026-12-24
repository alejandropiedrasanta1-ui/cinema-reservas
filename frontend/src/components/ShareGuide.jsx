// «Usar la app en otro equipo»: tutorial dentro de Base de datos, con los pasos que ya están
// hechos marcados y el botón para copiar la dirección que necesita la otra computadora.
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ChevronDown, Cloud, Copy, ExternalLink, Link2, Loader2, Lock, MonitorSmartphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { shareStorageUrl } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { copyText } from "@/lib/offer";

const ATLAS_URL = "https://www.mongodb.com/cloud/atlas/register";
const DOWNLOAD_URL = "https://github.com/alejandropiedrasanta1-ui/cinema-reservas/releases/latest";
const btn = "inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold";

function Steps({ items }) {
  return (
    <ol className="space-y-3.5">
      {items.map(({ t, d, done }, i) => (
        <li key={i} className="flex gap-3">
          <span className={`w-7 h-7 shrink-0 rounded-full grid place-items-center text-xs font-black ${done ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
            {done ? <Check size={14} strokeWidth={3} aria-label="Hecho" /> : i + 1}
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="text-sm font-bold text-slate-800">{t}</p>
            {d && <div className="text-xs text-slate-600 mt-1 leading-relaxed space-y-2">{d}</div>}
          </div>
        </li>
      ))}
    </ol>
  );
}

// Copia la dirección completa de la nube. Si la app tiene contraseña, el servidor la pide.
function CopyAddress() {
  const { toast } = useToast();
  const [ask, setAsk] = useState(false);
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const run = async (e) => {
    e?.preventDefault();
    setBusy(true);
    try {
      const { url } = await shareStorageUrl(pass);
      await copyText(url);
      setAsk(false); setPass(""); setCopied(true); setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      if (err?.response?.status === 401 && !ask) setAsk(true);
      else toast({ title: "No se pudo copiar", description: apiMsg(err), variant: "destructive" });
    } finally { setBusy(false); }
  };
  if (ask) return (
    <form onSubmit={run} className="flex gap-2 max-w-sm">
      <input type="password" autoFocus value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Contraseña de la app" autoComplete="current-password"
        data-testid="share-password" className="flex-1 min-w-0 bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-sky-300" />
      <button type="submit" disabled={!pass || busy} className={`${btn} btn-primary text-white disabled:opacity-50`}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Lock size={13} />} Copiar</button>
    </form>
  );
  return (
    <button type="button" onClick={run} disabled={busy} data-testid="share-copy" className={`${btn} btn-primary text-white disabled:opacity-60`}>
      {busy ? <Loader2 size={13} className="animate-spin" /> : copied ? <Check size={13} /> : <Copy size={13} />} {copied ? "Dirección copiada" : "Copiar dirección para la otra PC"}
    </button>
  );
}

export default function ShareGuide({ st }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [way, setWay] = useState("cloud");
  const cloud = !!st.cloud;
  const quote = (s) => <b className="text-slate-800">«{s}»</b>;

  const first = [
    { done: cloud, t: "Crea tu cuenta gratis en MongoDB Atlas", d: !cloud && (
      <>
        <p>Es el servicio que guarda los datos en internet. No pide tarjeta. Al terminar, crea una base ({quote("Create")}) y elige el plan gratis ({quote("Free")} o {quote("M0")}). Atlas cambia a veces los nombres de sus menús; si alguno no coincide, busca el más parecido.</p>
        <a href={ATLAS_URL} target="_blank" rel="noreferrer" className={`${btn} border border-slate-200 bg-white text-slate-700`}><ExternalLink size={13} /> Abrir MongoDB Atlas</a>
      </>) },
    { done: cloud, t: "Crea el usuario de la base", d: !cloud && <p>En {quote("Database Access")} agrega un usuario y una contraseña larga, solo con letras y números. Anótala: la usas en el paso 4.</p> },
    { done: cloud, t: "Permite la conexión desde tus equipos", d: !cloud && <p>En {quote("Network Access")} toca {quote("Add IP Address")} y luego {quote("Allow access from anywhere")}. Tus datos siguen protegidos por el usuario y la contraseña.</p> },
    { done: cloud, t: "Copia la dirección y pégala aquí", d: !cloud && <p>En Atlas toca {quote("Connect")} y {quote("Drivers")}. Copia la dirección que empieza con mongodb+srv:// y cambia &lt;db_password&gt; (o &lt;password&gt;) por la contraseña del paso 2. Después, en esta pantalla, enciende {quote("En la nube")} y pégala. Deja {quote("En esta PC")} encendido también.</p> },
  ];
  const second = [
    { t: "Copia la dirección y mándasela a la otra persona", d: cloud
      ? <><CopyAddress /><p>Compártela solo con gente de confianza: quien la tenga puede ver y cambiar tus reservas.</p></>
      : <p>El botón para copiarla aparece aquí cuando termines la parte 1.</p> },
    { t: "En la otra computadora, instala Cinema Reservas", d: <><p>Actívala con la misma licencia (sirve para 2 computadoras).</p>
      <a href={DOWNLOAD_URL} target="_blank" rel="noreferrer" className={`${btn} border border-slate-200 bg-white text-slate-700`}><ExternalLink size={13} /> Página de descarga</a></> },
    { t: "Ahí abre Base de datos, enciende «En la nube» y pega la dirección", d: <p>En menos de un minuto aparecen tus reservas, socios, paquetes y ajustes. Si tu app tiene contraseña, esa computadora también la pedirá.</p> },
    { t: "Listo: las dos quedan iguales", d: <p>Lo que cambies en una llega a la otra en menos de un minuto, aunque la primera esté apagada. Las dos pueden ver y editar. Sin internet siguen funcionando y se ponen al día al volver.</p> },
  ];
  const link = [
    { t: "Ponle contraseña a la app", d: <><p>En {quote("Ajustes › Seguridad")}, de 8 caracteres o más.</p>
      <button type="button" onClick={() => navigate("/ajustes")} className={`${btn} border border-slate-200 bg-white text-slate-700`}><Lock size={13} /> Ir a Ajustes</button></> },
    { t: "Enciende «Abrir la app desde el celular»", d: <p>Está en esa misma sección. También sirve para otra computadora: se abre en cualquier navegador, sin instalar nada.</p> },
    { t: "Manda la dirección y la contraseña a la otra persona", d: <p>Esta PC tiene que quedarse encendida y con la app abierta. La dirección cambia cada vez que reinicias la app.</p> },
  ];

  return (
    <div className="rounded-[28px] bg-white shadow-xl overflow-hidden" data-testid="share-guide">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} data-testid="share-guide-toggle" className="w-full flex items-center gap-3.5 p-5 text-left">
        <span className="w-11 h-11 shrink-0 rounded-2xl grid place-items-center text-white" style={{ background: "linear-gradient(135deg,#0ea5e9,#14b8a6)" }}><MonitorSmartphone size={20} /></span>
        <span className="flex-1 min-w-0">
          <span className="block text-base font-black text-slate-900">Usar la app en otro equipo</span>
          <span className="block text-xs text-slate-500">Paso a paso para que otra persona vea las mismas reservas en su computadora.</span>
        </span>
        <ChevronDown size={18} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
            <div className="px-5 pb-6 space-y-5">
              <div className="grid sm:grid-cols-2 gap-2.5">
                {[["cloud", Cloud, "Con la nube", "La mejor opción si van a trabajar los dos. Cada PC tiene la app y no depende de la otra."],
                  ["link", Link2, "Con un enlace", "Lo más rápido, sin crear cuentas. Tu PC tiene que estar encendida."]].map(([k, Icon, t, d]) => (
                  <button key={k} type="button" onClick={() => setWay(k)} aria-pressed={way === k} data-testid={`share-way-${k}`}
                    className={`text-left rounded-2xl border-2 p-3.5 transition-colors ${way === k ? "border-sky-500 bg-sky-50" : "border-slate-200 hover:border-slate-300"}`}>
                    <span className="flex items-center gap-2 text-sm font-black text-slate-800"><Icon size={16} className="text-sky-600" /> {t}</span>
                    <span className="block text-xs text-slate-600 mt-1">{d}</span>
                  </button>
                ))}
              </div>
              {way === "cloud" ? (
                <div className="grid lg:grid-cols-2 gap-6">
                  <div><h3 className="text-sm font-black text-slate-900 mb-3">1. En esta computadora (una sola vez)</h3>
                    {cloud ? <p className="flex items-center gap-2 text-sm font-bold text-emerald-700"><Check size={16} strokeWidth={3} /> Ya está conectada a la nube</p> : <Steps items={first} />}</div>
                  <div><h3 className="text-sm font-black text-slate-900 mb-3">2. Para sumar otra computadora</h3><Steps items={second} /></div>
                </div>
              ) : <Steps items={link} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
