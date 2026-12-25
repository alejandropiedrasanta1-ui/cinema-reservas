// Lo que rodea a una interfaz que no es la clásica: la elegida ocupa toda la ventana en agenda, equipo y
// metas; las demás páginas (ficha, ajustes, base de datos…) se abren como siempre con una barra de su estilo.
import "./fuentes.css";
import "./base/base.css";
import "./base/piel.css";
import "./base/piel.gen.css";
import "./hojas.css";
import { Component, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { MoreHorizontal, Search } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useNavItems } from "@/components/sidebar/navItems";
import GithubUpdateNotifier from "@/components/GithubUpdateNotifier";
import UpdateFailureDialog from "@/components/UpdateFailureDialog";
import UpdateProgressToast from "@/components/UpdateProgressToast";
import ReservationForm from "@/components/ReservationFormLazy";
import { lazyPage } from "@/lib/lazyPage";
import PageErrorBoundary from "@/components/PageErrorBoundary";
import { SeccionesContext } from "@/lib/secciones";
import { INTERFACES, getInterfaz } from "./catalogo";
import { puedeSalir } from "./base/guardia";
import { useEstudio } from "./useEstudio";

const PANTALLAS = Object.fromEntries(INTERFACES.filter((i) => i.carga).map((i) => [i.id, lazyPage(i.carga)]));
const RUTAS = { agenda: "/dashboard", lista: "/calendario?vista=lista", equipo: "/socios", metas: "/metas", ajustes: "/ajustes", datos: "/base-de-datos", apariencia: "/apariencia", actualizaciones: "/actualizaciones" };
const PROPIAS = ["/dashboard", "/calendario", "/socios", "/metas"];
const vistaDe = (ruta) => (ruta === "/socios" ? "equipo" : ruta === "/metas" ? "metas" : "agenda");
// Las interfaces totales dibujan también la lista, la ficha y el marco de las demás páginas
const vistaTotal = ({ pathname, search }) => (pathname.startsWith("/reservaciones/") ? "ficha" : pathname === "/calendario" && new URLSearchParams(search).get("vista") === "lista" ? "lista" : Object.keys(RUTAS).find((v) => v !== "lista" && RUTAS[v] === pathname) || "agenda");
const PAGINAS = { ajustes: lazyPage(() => import("@/pages/Settings")), datos: lazyPage(() => import("@/pages/DatabasePage")), apariencia: lazyPage(() => import("@/pages/AppearancePage")), actualizaciones: lazyPage(() => import("@/pages/UpdatesPage")) };

/** Interfaz puesta. En ventanas angostas (y en el celular) se usa la clásica, que se adapta a ellas. */
export function useInterfaz() {
  const { interfaz } = useSettings();
  const [ancha, setAncha] = useState(() => window.matchMedia("(min-width: 900px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)"), on = () => setAncha(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return ancha ? getInterfaz(interfaz).id : "clasica";
}
/** ¿Esta dirección la dibuja la interfaz? La lista con buscador y «?clasico=1» abren la página de siempre. */
export const esVistaPropia = ({ pathname, search }, id) => {
  const p = new URLSearchParams(search);
  if (p.get("clasico") === "1") return false;
  if (getInterfaz(id).total) return PROPIAS.includes(pathname) || pathname.startsWith("/reservaciones/") || Object.values(RUTAS).includes(pathname);
  return PROPIAS.includes(pathname) && p.get("vista") !== "lista";
};

/** Colores, letra y formas de una interfaz: los toman las páginas de siempre, las ventanas y los avisos (piel.css). */
function usePiel(id) {
  const { darkMode } = useSettings(), i = getInterfaz(id);
  useLayoutEffect(() => {
    if (!i.piel) return undefined;
    const raiz = document.documentElement, v = { ...i.piel, ...(darkMode ? i.piel.oscuro : {}) }, puestas = [];
    for (const [k, x] of Object.entries(v)) if (typeof x === "string") { const n = `--p-${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`; raiz.style.setProperty(n, x); puestas.push(n); }
    raiz.dataset.piel = i.id;
    return () => { delete raiz.dataset.piel; puestas.forEach((n) => raiz.style.removeProperty(n)); };
  }, [i, darkMode]);
}

const variables = (b, oscuro) => { const c = { ...b, ...(oscuro ? b.oscuro : {}) }; return { "--b-fondo": c.fondo, "--b-tinta": c.tinta, "--b-suave": c.suave, "--b-activo": c.activo, "--b-activo-tinta": c.activoTinta, "--b-linea": c.linea, "--b-radio": c.radio, "--b-letra": c.letra }; };

/** Logo del negocio, si puso uno; si no, el nombre de la app. */
export function Marca({ className = "" }) {
  const { logoUrl, logoHidden } = useSettings();
  if (logoHidden) return null;
  return <span className={`if-marca ${className}`}>{logoUrl ? <img src={logoUrl} alt="" /> : "Cinema Reservas"}</span>;
}

/** Botón «Más» con el resto de las páginas. Se viste con --mas-fondo, --mas-tinta, --mas-toque y --mas-radio. */
export function MenuMas({ className = "", children }) {
  const { language } = useSettings();
  const es = language !== "en";
  const items = useNavItems().filter((i) => !["/dashboard", "/calendario", "/socios", "/metas"].includes(i.path));
  const [abierto, setAbierto] = useState(false);
  const caja = useRef(null);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e) => { if (!caja.current?.contains(e.target)) setAbierto(false); };
    const tecla = (e) => { if (e.key === "Escape") { setAbierto(false); caja.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", fuera); document.addEventListener("keydown", tecla);
    return () => { document.removeEventListener("pointerdown", fuera); document.removeEventListener("keydown", tecla); };
  }, [abierto]);
  return (
    <span className="if-mas" ref={caja}>
      <button type="button" className={className} aria-haspopup="true" aria-expanded={abierto} aria-label={es ? "Más opciones" : "More options"} data-testid="if-mas" onClick={() => setAbierto((v) => !v)}>{children || <MoreHorizontal size={22} />}</button>
      {abierto && (
        <span className="if-mas-caja" onClick={() => setAbierto(false)}>
          <Link to="/calendario?vista=lista"><Search size={18} />{es ? "Buscar reservas" : "Search bookings"}</Link>
          {items.map((i) => <Link key={i.path} to={i.path}><i.icon size={18} />{i.label}</Link>)}
        </span>
      )}
    </span>
  );
}

function Barra({ id }) {
  const { darkMode } = useSettings();
  const items = useNavItems(), { pathname } = useLocation();
  const activa = (p) => pathname === p || (p === "/calendario" && pathname.startsWith("/reservaciones"));
  const principal = ["/dashboard", "/calendario", "/socios", "/metas"];
  const grupo = (l) => l.map((i) => <Link key={i.path} to={i.path === "/calendario" ? "/calendario?vista=lista" : i.path} aria-current={activa(i.path) ? "page" : undefined} data-testid={`nav-${i.path.slice(1)}`}>{i.label}</Link>);
  return (
    <header className="if-barra" style={variables(getInterfaz(id).barra, darkMode)}>
      <Marca />
      <nav>{grupo(items.filter((i) => principal.includes(i.path)))}<span className="if-raya" />{grupo(items.filter((i) => !principal.includes(i.path)))}</nav>
    </header>
  );
}

// Las pestañas de Ajustes en las interfaces que no dibujan esa página
function Pestanas({ lista, activa, elegir }) {
  return (
    <nav className="if-pestanas" aria-label="Ajustes">
      {lista.map(({ id, titulo, Icono }) => <button key={id} type="button" aria-current={id === activa ? "true" : undefined} data-testid={`pestana-${id}`} onClick={() => elegir(id)}><Icono size={18} aria-hidden="true" /><span>{titulo}</span></button>)}
    </nav>
  );
}

// Lista, ficha, ajustes, datos… vestidas con la piel de la interfaz, que las hace entrar a su manera (hojas.css)
function Hoja({ id, children }) {
  const vista = vistaTotal(useLocation()), [lista, activa, elegir, contexto] = useSecciones(vista), hoja = useRef(null);
  // al pasar a otra página se repite la entrada, sin volver a montarla: la anterior sigue a la vista hasta que la nueva está lista
  useLayoutEffect(() => { const h = hoja.current; h.toggleAttribute("data-repite", true); void h.offsetWidth; h.toggleAttribute("data-repite", false); }, [vista]);
  return (
    <div className="if-hoja" ref={hoja} data-hoja={id} data-vista={vista}>
      {vista === "ajustes" && <Pestanas lista={lista} activa={activa} elegir={elegir} />}
      <SeccionesContext.Provider value={vista === "ajustes" ? contexto : null}><div className="if-clasica" data-pagina={vista}>{children}</div></SeccionesContext.Provider>
    </div>
  );
}

export default function Marco({ id, propia, children }) {
  usePiel(getInterfaz(id).total ? null : id);      // las totales la ponen ellas mismas (Escenario)
  return (
    <div className="min-h-screen" data-interfaz={id} style={{ position: "relative", zIndex: 1 }}>
      <GithubUpdateNotifier />
      <UpdateFailureDialog />
      <UpdateProgressToast />
      {!propia && <Barra id={id} />}
      <main className={propia ? "if-main" : "relative z-10"}>{propia ? children : <Hoja id={id}>{children}</Hoja>}</main>
    </div>
  );
}

// Si una interfaz falla, nunca deja a nadie fuera de sus datos: se ofrece volver a la clásica
class Rescate extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { import("@/lib/errorReporter").then(({ reportError }) => reportError({ source: "frontend", message: `Interfaz ${this.props.id}: ${error?.message}`, stack: error?.stack || "" })).catch(() => {}); }
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="if-roto" role="alert"><p><b>{this.props.es ? "Esta interfaz no se pudo mostrar." : "This interface could not be shown."}</b><br />{this.props.es ? "Tus datos están a salvo." : "Your data is safe."}</p><button type="button" onClick={this.props.salir}>{this.props.es ? "Usar la interfaz clásica" : "Use the classic interface"}</button></div>;
  }
}

export function InterfazActiva({ id }) {
  const { changeInterfaz, language } = useSettings();
  return <Rescate key={id} id={id} es={language !== "en"} salir={() => changeInterfaz("clasica")}><Escenario id={id} /></Rescate>;
}

function Escenario({ id }) {
  const datos = useEstudio(), navigate = useNavigate(), lugar = useLocation(), { pathname } = lugar;
  const { darkMode, animations } = useSettings(), interfaz = getInterfaz(id), total = !!interfaz.total;
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState(null);            // formulario: null = cerrado; { fecha } nueva; { r, luego } editar todo
  usePiel(total ? id : null);
  const ir = useCallback(async (v) => { if (await puedeSalir()) navigate(RUTAS[v] || v); }, [navigate]);
  const abrir = useCallback(async (rid) => { if (await puedeSalir()) navigate(`/reservaciones/${rid}`); }, [navigate]);
  const nueva = useCallback((f = "") => setForm({ fecha: typeof f === "string" ? f : "" }), []);
  const editar = useCallback((r, luego) => setForm({ r, luego }), []), salirA = useCallback((v) => navigate(RUTAS[v] || v), [navigate]);
  useEffect(() => {
    if (params.get("nueva") !== "1") return;
    setForm({ fecha: "" }); setParams((p) => { p.delete("nueva"); return p; }, { replace: true });
  }, [params, setParams]);
  // en una interfaz total los enlaces normales también preguntan si hay algo sin guardar
  useEffect(() => {
    if (!total) return undefined;
    const on = (e) => { const a = e.target.closest?.("a[href^='/']"); if (!a || a.target === "_blank" || e.ctrlKey || e.metaKey || e.defaultPrevented) return; e.preventDefault(); e.stopPropagation(); ir(a.getAttribute("href")); };
    document.addEventListener("click", on, true); return () => document.removeEventListener("click", on, true);
  }, [total, ir]);
  const quieto = !animations || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const estudio = useMemo(() => ({ ...datos, editar, salirA, quieto }), [datos, editar, salirA, quieto]);
  const vista = total ? vistaTotal(lugar) : vistaDe(pathname);
  const Pantalla = PANTALLAS[id], fondo = total ? "var(--p-fondo)" : variables(interfaz.barra, darkMode)["--b-fondo"];
  const [secciones, activa, elegir, contexto] = useSecciones(vista), Pagina = PAGINAS[vista];
  const pagina = Pagina && <PageErrorBoundary key={vista}><Suspense fallback={null}><SeccionesContext.Provider value={vista === "ajustes" ? contexto : null}><div className="if-clasica" data-pagina={vista}><Pagina /></div></SeccionesContext.Provider></Suspense></PageErrorBoundary>;
  return (
    <div className={total ? "if-raiz if-total" : "if-raiz"} style={{ background: fondo }}>
      <Suspense fallback={null}><Pantalla estudio={estudio} vista={vista} id={vista === "ficha" ? decodeURIComponent(pathname.split("/")[2] || "") : ""} ir={ir} abrir={abrir} nueva={nueva} pagina={pagina} secciones={{ lista: secciones, activa, elegir }} /></Suspense>
      {form && <ReservationForm initialDate={form.fecha} reservation={form.r} onClose={() => setForm(null)} onSaved={() => { const { luego } = form; setForm(null); datos.recargar(); luego?.(); }} />}
    </div>
  );
}
// Las secciones de Ajustes como pestañas: cada tarjeta se apunta sola (lib/secciones.js) y la interfaz dibuja la fila
function useSecciones(vista) {
  const [lista, setLista] = useState([]), [activa, setActiva] = useState("");
  const registra = useCallback((s) => { setLista((l) => (l.some((x) => x.id === s.id) ? l.map((x) => (x.id === s.id ? s : x)) : [...l, s])); return () => setLista((l) => l.filter((x) => x.id !== s.id)); }, []);
  const cual = lista.some((s) => s.id === activa) ? activa : lista[0]?.id || "", contexto = useMemo(() => ({ activa: cual, registra }), [cual, registra]);
  return [vista === "ajustes" ? lista : [], cual, setActiva, contexto];
}
