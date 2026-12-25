// Diseños del menú lateral (Apariencia › Menú lateral). Cada uno cambia la estructura, no solo el
// color: tiras de cine, mosaico, dock, separadores… Los estilos están en sidebar.css.
// «clasico» es el menú de siempre y lo dibuja Layout.jsx.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { getCalendarEvents } from "@/lib/api";
import { getEventTypeName } from "@/lib/eventConfig";
import { localDate } from "@/lib/apiMsg";
import "./sidebar.css";

// w: ancho con nombres · c: ancho solo con iconos · x: separación del borde · gap: hasta el contenido
export const SIDEBAR_DESIGNS = [
  { id: "clasico",   name: "Clásico",       en: "Classic",     desc: "El de siempre: isla flotante con iconos de color" },
  { id: "cine",      name: "Cinta de cine", en: "Film strip",  desc: "Fotogramas con perforaciones; la sección activa se ilumina", w: 214, c: 104, x: 0, gap: 8 },
  { id: "mosaico",   name: "Mosaico",       en: "Mosaic",      desc: "Cuadros grandes de color, dos por fila", w: 236, c: 92, x: 12, gap: 4 },
  { id: "dock",      name: "Dock",          en: "Dock",        desc: "Barra pequeña de iconos que crecen al pasar el ratón", w: 68, c: 68, x: 18, gap: 8 },
  { id: "carpetas",  name: "Separadores",   en: "File tabs",   desc: "Pestañas de carpeta que salen del borde", w: 226, c: 84, x: 0, gap: 4 },
  { id: "revista",   name: "Revista",       en: "Editorial",   desc: "Solo letras grandes y números, sin iconos ni fondo", w: 246, c: 92, x: 0, gap: 0 },
  { id: "metro",     name: "Línea de metro", en: "Metro line", desc: "Un recorrido con estaciones; se llena hasta donde estás", w: 226, c: 84, x: 0, gap: 8 },
  { id: "consola",   name: "Consola",       en: "Terminal",    desc: "Texto de terminal; también con Alt + número", w: 232, c: 76, x: 12, gap: 4 },
  { id: "neon",      name: "Neón",          en: "Neon",        desc: "Letrero nocturno con luz de tu color", w: 230, c: 84, x: 14, gap: 4 },
  { id: "boletos",   name: "Boletos",       en: "Tickets",     desc: "Cada sección es una entrada con su descripción", w: 246, c: 92, x: 10, gap: 4 },
  { id: "doble",     name: "Panel doble",   en: "Two panels",  desc: "Iconos a la izquierda y un resumen con tu próximo evento", w: 268, c: 68, x: 0, gap: 8 },
];
export const getDesign = (id) => SIDEBAR_DESIGNS.find((d) => d.id === id && d.w) || null;
export const designWidth = (d, compact) => (compact ? d.c : d.w);
export const designMargin = (d, compact) => designWidth(d, compact) + d.x + d.gap;

const ABOUT = {
  "/dashboard": ["Resumen de tu mes", "Your month at a glance"], "/calendario": ["Fechas y clientes", "Dates and clients"],
  "/socios": ["Equipo y pagos", "Team and payments"], "/metas": ["Avance del año", "Yearly progress"],
  "/base-de-datos": ["Guardado y copias", "Storage and backups"], "/apariencia": ["Colores y menú", "Colors and menu"],
  "/ajustes": ["Paquetes y avisos", "Packages and alerts"], "/actualizaciones": ["Novedades", "What's new"],
};
const about = (path, es) => (ABOUT[path] || ["", ""])[es ? 0 : 1];
// segundo color del degradado de cada sección (el más intenso)
const tone = (tile) => (tile.match(/#[0-9a-f]{6}/gi) || ["#6366f1"]).at(-1);
const isOn = (path, now) => now === path || now.startsWith(path + "/") || (path === "/calendario" && now.startsWith("/reservaciones"));

// En las miniaturas no hay enlaces: es el mismo menú, quieto y sin foco
function Item({ it, i, on, preview, compact, className = "", children }) {
  const props = { className: `sb-item ${on ? "is-on" : ""} ${className}`, style: { "--tone": tone(it.tile), "--i": i } };
  if (preview) return <span {...props}>{children}</span>;
  return (
    <Link to={it.path} {...props} data-testid={`nav-${it.path.replace("/", "")}`} aria-current={on ? "page" : undefined}
      aria-label={it.label} title={compact ? it.label : undefined}>{children}</Link>
  );
}

function Brand({ logo, compact }) {
  if (logo.hidden) return null;
  const h = compact ? 34 : Math.min(Math.max(logo.size || 40, 24), 72);
  return <div className="sb-brand"><img src={logo.url || "/logo.png"} alt="" style={{ height: h, maxWidth: compact ? 48 : 130 }} /></div>;
}

/* Resumen del diseño «Panel doble»: sección actual, próximo evento y acceso a una reserva nueva */
function Summary({ it, es, preview }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [next, setNext] = useState(null);
  useEffect(() => {
    if (preview) return;
    let alive = true;
    getCalendarEvents().then((l) => {
      const today = localDate();
      const n = (l || []).filter((e) => (e.event_date || "") >= today).sort((a, b) => (a.event_date + (a.event_time || "99")).localeCompare(b.event_date + (b.event_time || "99")))[0];
      if (alive) setNext(n || null);
    }).catch(() => {});
    return () => { alive = false; };
  }, [preview, pathname]);
  const ev = preview ? { client_name: "Ana y Luis", event_type: "Boda", event_date: localDate(new Date(), 6), event_time: "18:00" } : next;
  const days = ev ? Math.round((new Date(ev.event_date + "T00:00:00") - new Date(localDate() + "T00:00:00")) / 86400000) : 0;
  const when = days === 0 ? (es ? "Hoy" : "Today") : days === 1 ? (es ? "Mañana" : "Tomorrow") : es ? `En ${days} días` : `In ${days} days`;
  const now = new Date();
  return (
    <div className="sb-summary">
      <p className="sb-day"><strong>{now.getDate()}</strong><span>{now.toLocaleDateString(es ? "es-MX" : "en-US", { weekday: "long" })}<br />{now.toLocaleDateString(es ? "es-MX" : "en-US", { month: "long" })}</span></p>
      <div><h2>{it?.label || ""}</h2><p>{about(it?.path, es)}</p></div>
      {ev && (
        <button type="button" className="sb-next" tabIndex={preview ? -1 : 0} onClick={() => !preview && navigate(`/reservaciones/${ev.id}`)}>
          <em>{when}{ev.event_time ? ` · ${ev.event_time}` : ""}</em><b>{ev.client_name}</b><span>{getEventTypeName(ev.event_type)}</span>
        </button>
      )}
      <button type="button" className="sb-new" tabIndex={preview ? -1 : 0} onClick={() => !preview && navigate("/calendario?nueva=1")}><Plus size={15} strokeWidth={2.6} /> {es ? "Nueva reserva" : "New reservation"}</button>
    </div>
  );
}

const two = (n) => String(n).padStart(2, "0");
/* Qué lleva cada botón según el diseño */
const INSIDE = {
  cine: ({ it, i, compact, Icon }) => <><i className="sb-code">{i + 1}A</i><Icon size={18} strokeWidth={2} />{!compact && <span>{it.label}</span>}</>,
  mosaico: ({ it, compact, Icon }) => <><Icon size={compact ? 20 : 22} strokeWidth={2.1} />{!compact && <span>{it.label}</span>}</>,
  dock: ({ it, Icon }) => <><b className="sb-ico"><Icon size={20} strokeWidth={2.1} /></b><span className="sb-tip">{it.label}</span></>,
  carpetas: ({ it, compact, Icon }) => <>{!compact && <span>{it.label}</span>}<Icon size={18} strokeWidth={2.2} /></>,
  revista: ({ it, i, compact }) => <><i>{two(i + 1)}</i>{!compact && <span>{it.label}</span>}</>,
  metro: ({ it, compact, Icon }) => <><b className="sb-stop"><Icon size={compact ? 17 : 14} strokeWidth={2.4} /></b>{!compact && <span>{it.label}</span>}</>,
  consola: ({ it, i, compact }) => <><i>{i + 1}</i>{!compact && <span>{it.label.toLowerCase().replace(/\s+/g, "-")}</span>}</>,
  neon: ({ it, compact, Icon }) => <><Icon size={18} strokeWidth={1.8} />{!compact && <span>{it.label}</span>}</>,
  boletos: ({ it, compact, Icon, es }) => <><b className="sb-stub"><Icon size={19} strokeWidth={2.1} /></b>{!compact && <span><strong>{it.label}</strong><small>{about(it.path, es)}</small></span>}</>,
  doble: ({ it, Icon }) => <><Icon size={20} strokeWidth={2} /><span className="sb-tip">{it.label}</span></>,
};

export default function DesignedSidebar({ id, items, logo, compact = false, es = true, preview = false }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const d = getDesign(id);
  const active = preview ? 1 : items.findIndex((it) => isOn(it.path, pathname));

  // Consola: Alt + número abre la sección (como dice al pie)
  useEffect(() => {
    if (preview || id !== "consola") return;
    const onKey = (e) => {
      const n = /^Digit([1-9])$/.exec(e.code)?.[1];
      if (!e.altKey || e.ctrlKey || e.metaKey || !n || !items[n - 1]) return;
      e.preventDefault(); navigate(items[n - 1].path);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [id, items, navigate, preview]);

  if (!d) return null;
  const Inside = INSIDE[id];
  const small = compact || id === "dock";
  const nav = (
    <nav className="sb-nav" aria-label={es ? "Menú principal" : "Main menu"} style={{ "--n": items.length, "--at": Math.max(0, active) }}>
      {items.map((it, i) => (
        <Item key={it.path} it={it} i={i} on={i === active} preview={preview} compact={compact && id !== "doble"}
          className={id === "mosaico" && !compact && (i === 0 || (i === items.length - 1 && items.length % 2 === 0)) ? "is-wide" : ""}>
          <Inside it={it} i={i} compact={small} Icon={it.icon} es={es} />
        </Item>
      ))}
    </nav>
  );
  return (
    <aside className={`sb sb-${id} ${small ? "is-small" : ""} ${preview ? "is-preview" : ""}`} aria-hidden={preview || undefined}
      style={{ width: designWidth(d, compact), "--x": `${d.x}px` }} data-testid={preview ? undefined : `sidebar-${id}`}>
      {id === "doble" ? <><div className="sb-rail"><Brand logo={logo} compact />{nav}</div>{!compact && <Summary it={items[active]} es={es} preview={preview} />}</>
        : <>
            {id === "consola" ? <p className="sb-prompt">{small ? "~$" : "cinema@reservas:~$"}</p> : <Brand logo={logo} compact={small} />}
            {nav}
            {id === "consola" && !small && <p className="sb-foot">Alt + 1…{Math.min(9, items.length)}</p>}
          </>}
    </aside>
  );
}
