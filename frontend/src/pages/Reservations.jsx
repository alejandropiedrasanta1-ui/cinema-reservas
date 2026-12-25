import { confirmar } from "@/lib/confirmar";
import { memo, useCallback, useDeferredValue, useEffect, useRef, useState, useMemo } from "react";
import { useNavigate, useNavigationType } from "react-router-dom";
import { getReservations, deleteReservation, peekApi } from "@/lib/api";
import { Plus, Trash2, Eye, Search, FileDown, ChevronDown, ChevronUp, SlidersHorizontal, CalendarCheck, CalendarRange, Layers, Tag, CheckCircle2, Clock3, LayoutGrid } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Grafico from "@/components/motion/Grafico";
import { useSettings, STATUS_COLOR_CLASSES } from "@/context/SettingsContext";
import ReservationForm from "@/components/ReservationFormLazy";
import { useToast } from "@/hooks/use-toast";
import { usePdf } from "@/components/ExportCard";
import { getEventConfig, getEventTypeName, getEventTypeList, tinta } from "@/lib/eventConfig";
import PageHeader from "@/components/PageHeader";
import FancySelect from "@/components/ui/FancySelect";
import { apiMsg } from "@/lib/apiMsg";

// «jose» encuentra «José»: sin acentos ni mayúsculas
const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Búsqueda y filtros en uso: se conservan al abrir una reserva y volver atrás
let lastFilters = {};

// La que se borra se encoge y deja sitio; las que quita un filtro solo se desvanecen
const SALIDA = { fuera: (r) => (r ? { opacity: 0, height: 0, marginBottom: -10, scale: 0.96, transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] } } : { opacity: 0, transition: { duration: 0.12 } }) };
const FALLBACK_COLOR = "bg-slate-100/80 text-slate-700 border-slate-200/60";

const formatDate = (d) => { if (!d) return "-"; const [y,m,day] = d.split("-"); return `${day}/${m}/${y}`; };

// Una reserva de la lista. Memorizada: al escribir en el buscador solo se dibujan las que entran
const ReservationRow = memo(function ReservationRow({ r, delay, es, tr, statusColors, swapNameEventType, formatMoney, onOpen, onPdf, onDelete }) {
  const cfg = getEventConfig(r.event_type);
  const EvIcon = cfg.icon;
  const paidPercent = r.total_amount > 0 ? Math.min(100, ((r.advance_paid || 0) / r.total_amount) * 100) : 0;
  const statusClass = statusColors[r.status] || FALLBACK_COLOR;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      variants={SALIDA} exit="fuera"
      transition={{ delay, duration: 0.2, ease: "easeOut" }}
      whileHover={{ scale: 1.008, x: 4 }}
      className="group relative cursor-pointer"
      onClick={() => onOpen(r.id)}
      data-testid={`reservation-row-${r.id}`}
    >
      {/* Glow lateral animado */}
      <div
        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full opacity-70 group-hover:opacity-100 group-hover:w-1.5 transition-all duration-300"
        style={{ background: `linear-gradient(180deg, ${cfg.fg}, ${cfg.fg}88)` }}
      ></div>
      {/* Hover glow background */}
      <div
        className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none -z-10"
        style={{ background: `linear-gradient(90deg, ${cfg.fg}12, transparent 60%)` }}
      ></div>

      <div className="glass rounded-3xl border-white/50 shadow-xs group-hover:shadow-xl group-hover:border-white/80 transition-all duration-300 px-4 sm:px-5 py-4 pl-5 sm:pl-6">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-2 sm:gap-4">
          {/* Avatar/Icono principal */}
          <motion.div
            whileHover={{ rotate: [0, -6, 6, 0], scale: 1.08 }}
            transition={{ duration: 0.4 }}
            className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-xs"
            style={{ background: `linear-gradient(135deg, ${cfg.fg}22, ${cfg.fg}10)` }}
          >
            {swapNameEventType ? (
              <EvIcon size={22} style={{ color: tinta(cfg.fg) }} strokeWidth={2} />
            ) : (
              <span className="text-lg font-black" style={{ color: tinta(cfg.fg) }}>
                {r.client_name?.charAt(0).toUpperCase()}
              </span>
            )}
            {/* Badge tipo evento (esquina) */}
            {!swapNameEventType && (
              <div
                className="absolute -bottom-1 -right-1 w-6 h-6 rounded-xl flex items-center justify-center shadow-md border-2 border-white"
                style={{ background: cfg.fg }}
              >
                <EvIcon size={11} className="text-white" strokeWidth={2.5} />
              </div>
            )}
          </motion.div>

          {/* Info principal */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-black text-slate-900 text-base truncate">
                {swapNameEventType ? getEventTypeName(r.event_type) : r.client_name}
              </p>
              <span className={`text-[10px] px-2.5 py-0.5 rounded-full border font-black uppercase tracking-wider ${statusClass}`}>
                {tr.statuses[r.status] || r.status}
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 flex-wrap">
              <span className="flex items-center gap-1 font-semibold">
                <EvIcon size={12} style={{ color: tinta(cfg.fg) }} strokeWidth={2} />
                {swapNameEventType ? r.client_name : getEventTypeName(r.event_type)}
              </span>
              <span className="sm:hidden font-bold text-slate-700">{formatDate(r.event_date)}</span>
              {r.client_phone && (
                <>
                  <span className="text-slate-300">·</span>
                  <span className="font-medium">{r.client_phone}</span>
                </>
              )}
              {r.venue && (
                <>
                  <span className="text-slate-300 hidden sm:inline">·</span>
                  <span className="font-medium hidden sm:inline truncate max-w-[180px]">{r.venue}</span>
                </>
              )}
            </div>
          </div>

          {/* Fecha */}
          <div className="hidden sm:flex flex-col items-end shrink-0 min-w-[90px]">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{es ? "Fecha" : "Date"}</span>
            <span className="font-black text-slate-800 text-sm mt-0.5">{formatDate(r.event_date)}</span>
          </div>

          {/* Monto + Progreso */}
          <div className="hidden md:flex flex-col items-end shrink-0 min-w-[140px]">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider">{es ? "Pagado" : "Paid"}</span>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span className="font-black text-emerald-600 text-sm">{formatMoney(r.advance_paid)}</span>
              <span className="text-[10px] text-slate-400 font-semibold">/ {formatMoney(r.total_amount)}</span>
            </div>
            {r.total_amount > 0 && (
              <div className="w-28 h-1.5 bg-slate-100 rounded-full mt-1.5 overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: paidPercent / 100 }}
                  transition={{ duration: 0.35, delay, ease: "easeOut" }}
                  style={{ transformOrigin: "left" }}
                  className="h-full w-full rounded-full theme-progress"
                />
              </div>
            )}
          </div>

          {/* Acciones */}
          <div className="flex items-center justify-end gap-1 shrink-0 basis-full sm:basis-auto -mt-1 sm:mt-0" onClick={e => e.stopPropagation()}>
            <motion.button
              whileHover={{ scale: 1.15, rotate: -5 }}
              whileTap={{ scale: 0.9 }}
              onClick={() => onOpen(r.id)}
              className="p-2.5 rounded-2xl bg-white/40 hover:bg-indigo-500/90 text-slate-400 hover:text-white transition-colors shadow-xs hover:shadow-md"
              data-testid={`view-btn-${r.id}`}
              title={es ? "Ver detalle" : "View"}
            >
              <Eye size={15} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.15, rotate: 5 }}
              whileTap={{ scale: 0.9 }}
              onClick={e => onPdf(r, e)}
              className="p-2.5 rounded-2xl bg-white/40 hover:bg-emerald-500/90 text-slate-400 hover:text-white transition-colors shadow-xs hover:shadow-md"
              data-testid={`pdf-btn-${r.id}`}
              title="PDF"
            >
              <FileDown size={15} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.15, rotate: -5 }}
              whileTap={{ scale: 0.9 }}
              onClick={e => onDelete(r, e)}
              className="p-2.5 rounded-2xl bg-white/40 hover:bg-red-500/90 text-slate-400 hover:text-white transition-colors shadow-xs hover:shadow-md"
              data-testid={`delete-btn-${r.id}`}
              title={es ? "Eliminar" : "Delete"}
            >
              <Trash2 size={15} />
            </motion.button>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

const byDate = (list) => [...list].sort((a, b) => (a.event_date || "").localeCompare(b.event_date || ""));

export default function Reservations({ embedded = false }) {
  // lo último leído: la lista sale al instante y se refresca en silencio
  const [cached] = useState(() => peekApi("/reservations"));
  const [reservations, setReservations] = useState(() => byDate(cached ?? []));
  const [loading, setLoading] = useState(!cached);
  const kept = useNavigationType() === "POP" ? lastFilters : {};
  const [search, setSearch] = useState(kept.search ?? "");
  const [filterType, setFilterType] = useState(kept.filterType ?? "all");
  const [filterStatus, setFilterStatus] = useState(kept.filterStatus ?? "all");
  const [filterPackage, setFilterPackage] = useState(kept.filterPackage ?? "all");
  const [filterDateFrom, setFilterDateFrom] = useState(kept.filterDateFrom ?? "");
  const [filterDateTo, setFilterDateTo] = useState(kept.filterDateTo ?? "");
  const [filterMonth, setFilterMonth] = useState(kept.filterMonth ?? "current"); // "current" | "all"
  const [visibleCount, setVisibleCount] = useState(kept.visibleCount ?? 12);
  useEffect(() => {
    lastFilters = { search, filterType, filterStatus, filterPackage, filterDateFrom, filterDateTo, filterMonth, visibleCount };
  }, [search, filterType, filterStatus, filterPackage, filterDateFrom, filterDateTo, filterMonth, visibleCount]);
  const [showExtraFilters, setShowExtraFilters] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const { tr, formatMoney, activeStatuses, swapNameEventType, eventConfigs } = useSettings();
  const makePdf = usePdf();
  const l = tr.list;
  const es = l.colClient !== "Client";

  // Build dynamic status color lookup from activeStatuses
  const statusColors = useMemo(() => Object.fromEntries(
    activeStatuses.map(s => [s.key, STATUS_COLOR_CLASSES[s.color] || FALLBACK_COLOR])
  ), [activeStatuses]);

  // Acciones de las filas: siempre la misma función por fuera (así las filas memorizadas no se
  // vuelven a dibujar) y la más reciente por dentro
  const actions = useRef({});
  const openRow = useCallback((id) => navigate(`/reservaciones/${id}`), [navigate]);
  const handleDownloadPDF = useCallback((r, e) => actions.current.pdf(r, e), []);
  const handleDelete = useCallback((r, e) => actions.current.remove(r, e), []);
  // Las filas entran una tras otra solo la primera vez; al buscar o filtrar salen sin espera
  const settled = useRef(false), [borrada, setBorrada] = useState(false);
  useEffect(() => { if (!loading) settled.current = true; }, [loading]);

  actions.current.pdf = async (r, e) => {
    e.stopPropagation();
    try {
      await makePdf("one", r);
      toast({ title: es ? "PDF descargado" : "PDF downloaded" });
    } catch (err) {
      toast({ title: es ? "No se pudo crear el PDF" : "Could not create the PDF", description: apiMsg(err), variant: "destructive" });
    }
  };

  const EVENT_TYPES = getEventTypeList({ includeHidden: true });   // los de fábrica y los que agregó el usuario

  const load = async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await getReservations();
      setReservations(byDate(data));
    } catch (err) { toast({ title: "No se pudieron cargar las reservas", description: apiMsg(err), variant: "destructive" }); }
    finally { if (!silent) setLoading(false); }
  };

  useEffect(() => { load({ silent: !!cached }); }, []);

  actions.current.remove = async (r, e) => {
    e.stopPropagation();
    const who = `${r.client_name} (${formatDate(r.event_date)})`;
    if (!(await confirmar({ titulo: es ? `¿Eliminar a ${who}?` : `Delete ${who}?`, detalle: es ? "No se puede deshacer." : "This cannot be undone.", si: es ? "Eliminar" : "Delete" }))) return;
    try { await deleteReservation(r.id); toast({ title: es ? "Reserva eliminada" : "Reservation deleted" }); setBorrada(true); await load({ silent: true }); setTimeout(() => setBorrada(false), 500); }
    catch (err) { toast({ title: es ? "No se pudo eliminar" : "Could not delete", description: apiMsg(err), variant: "destructive" }); }
  };

  // Current-month bounds (inclusive) as YYYY-MM-DD
  const monthBounds = useMemo(() => {
    const n = new Date();
    const y = n.getFullYear();
    const m = n.getMonth();
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);
    const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
    return { from: iso(first), to: iso(last), monthIdx: m, year: y };
  }, []);
  const monthNameEs = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  const monthNameEn = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const currentMonthLabel = (es ? monthNameEs : monthNameEn)[monthBounds.monthIdx];

  // El texto de cada reserva se prepara una vez (antes, el de todas en cada tecla), y la lista va
  // detrás de lo que escribes sin frenar el teclado
  const index = useMemo(() => new Map(reservations.map(r => [r.id, {
    text: plain([r.client_name, getEventTypeName(r.event_type), r.venue, r.client_phone, r.client_email, r.package_type, r.notes].join(" ")),
    phone: String(r.client_phone || "").replace(/\D/g, ""),
  }])), [reservations, eventConfigs]);
  const q = plain(useDeferredValue(search)).trim();
  const digits = q.replace(/\D/g, "");
  const filtered = useMemo(() => reservations.filter(r => {
    const ms = !q || index.get(r.id).text.includes(q)
      || (digits.length >= 4 && index.get(r.id).phone.includes(digits));   // teléfono con o sin espacios
    const mt = filterType === "all" || r.event_type === filterType;
    const ms2 = filterStatus === "all" || r.status === filterStatus;
    const mp = filterPackage === "all" || (r.package_type || "") === filterPackage;
    // Explicit range (advanced filters) takes precedence over quick month toggle
    const usingExplicitRange = !!(filterDateFrom || filterDateTo);
    let mdf = true, mdt = true;
    if (usingExplicitRange) {
      mdf = !filterDateFrom || (r.event_date && r.event_date >= filterDateFrom);
      mdt = !filterDateTo   || (r.event_date && r.event_date <= filterDateTo);
    } else if (filterMonth === "current" && !q) {     // al buscar se mira en todas: antes solo en este mes
      mdf = r.event_date && r.event_date >= monthBounds.from;
      mdt = r.event_date && r.event_date <= monthBounds.to;
    }
    return ms && mt && ms2 && mp && mdf && mdt;
  }), [reservations, index, q, digits, filterType, filterStatus, filterPackage, filterDateFrom, filterDateTo, filterMonth, monthBounds]);

  // Paquetes y estados que de verdad hay en las reservas (los propios incluidos)
  const packageOptions = useMemo(() => [...new Set(reservations.map(r => r.package_type).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [reservations]);
  const otherStatuses = useMemo(() => [...new Set(reservations.map(r => r.status).filter(s => s && !activeStatuses.some(a => a.key === s)))], [reservations, activeStatuses]);
  const onlyThisMonth = filterMonth === "current" && !q && !filterDateFrom && !filterDateTo;

  const visibleRows = filtered.slice(0, visibleCount);
  const hasMore = filtered.length > visibleCount;

  const resetFilters = () => {
    setSearch(""); setFilterType("all"); setFilterStatus("all");
    setFilterPackage("all"); setFilterDateFrom(""); setFilterDateTo("");
    setFilterMonth("current");
    setVisibleCount(12);
  };

  return (
    <div className={embedded ? "" : "px-4 sm:px-6 py-6 sm:py-8 max-w-7xl mx-auto"}>
      {!embedded && (
      <PageHeader
        icon={CalendarCheck}
        title={tr.nav.reservations}
        subtitle={es ? `${filtered.length} en total` : `${filtered.length} total`}
        gradient="linear-gradient(135deg,#0ea5e9,#6366f1,#8b5cf6)"
        right={(
          <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }} onClick={() => setShowForm(true)} data-testid="new-reservation-btn"
            className="flex items-center gap-2 px-5 py-2.5 rounded-full btn-primary text-white text-sm font-bold">
            <Plus size={16} /> {tr.common.newReservation}
          </motion.button>
        )}
      />
      )}

      <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.35, delay:0.1 }} className="flex flex-col gap-3 mb-5">
        {/* Buscador GRANDE + Filtros compactos en la misma fila */}
        <div className="flex flex-col xl:flex-row gap-3 items-stretch">
          {/* Buscador PROTAGONISTA */}
          <motion.div
            whileHover={{ scale: 1.005 }}
            className="relative flex-1 group"
          >
            <div className="absolute inset-0 rounded-3xl bg-linear-to-r from-(--t-from)/10 to-(--t-to)/10 opacity-0 group-focus-within:opacity-100 blur-xl transition-opacity duration-500 pointer-events-none"></div>
            <div className="relative flex items-center glass rounded-3xl border-white/60 shadow-xs hover:shadow-md focus-within:shadow-lg focus-within:ring-2 focus-within:ring-(--t-from)/30 transition-all duration-300">
              <motion.div
                animate={search ? { rotate: [0, -10, 10, 0] } : {}}
                transition={{ duration: 0.4 }}
                className="pl-5 pr-2 shrink-0"
              >
                <Search size={20} className="text-(--t-from)" strokeWidth={2.5} />
              </motion.div>
              <input
                value={search}
                onChange={e => { setSearch(e.target.value); setVisibleCount(12); }}
                placeholder={es ? "Buscar por nombre, teléfono, evento, lugar…" : "Search by name, phone, event, venue…"}
                className="w-full py-4 pr-4 text-base font-medium bg-transparent focus:outline-hidden placeholder-slate-400 text-slate-800"
                data-testid="search-input"
              />
              {search && (
                <motion.button
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={() => { setSearch(""); setVisibleCount(12); }}
                  className="mr-4 px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs font-bold transition-colors"
                >
                  {es ? "Limpiar" : "Clear"}
                </motion.button>
              )}
              {filtered.length > 0 && (
                <div className="hidden sm:flex mr-4 items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100/70 text-slate-500 text-xs font-bold shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  {filtered.length}
                </div>
              )}
            </div>
          </motion.div>

          {/* Filtros modernos */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {/* Segmented: Mes actual / Todos */}
            <div
              className="flex items-center gap-1 p-1 rounded-2xl glass border border-white/60 shadow-xs"
              data-testid="filter-month-segment"
            >
              {[
                { key: "current", label: es ? currentMonthLabel : currentMonthLabel, icon: CalendarRange },
                { key: "all",     label: es ? "Todos"          : "All",              icon: LayoutGrid },
              ].map(opt => {
                const isActive = filterMonth === opt.key;
                const OptIcon = opt.icon;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => { setFilterMonth(opt.key); setVisibleCount(12); }}
                    data-testid={`filter-month-${opt.key}`}
                    className={`relative px-3.5 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-colors flex items-center gap-1.5 ${
                      isActive ? "text-white" : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="reservations-month-pill" layoutDependency={opt.key}
                        className="absolute inset-0 rounded-xl btn-primary shadow-md"
                        transition={{ type: "spring", stiffness: 320, damping: 28 }}
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <OptIcon size={12} strokeWidth={2.4} />
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <FancySelect
              value={filterType}
              onChange={(v) => { setFilterType(v); setVisibleCount(12); }}
              active={filterType !== "all"}
              testId="filter-type"
              options={[
                { value: "all", label: es ? "Todos los tipos" : "All types", icon: Layers },
                ...EVENT_TYPES.map(t => {
                  const cfg = getEventConfig(t);
                  return { value: t, label: getEventTypeName(t), icon: cfg.icon, color: tinta(cfg.fg) };
                }),
              ]}
              minWidth={180}
            />

            <FancySelect
              value={filterStatus}
              onChange={(v) => { setFilterStatus(v); setVisibleCount(12); }}
              active={filterStatus !== "all"}
              testId="filter-status"
              options={[
                { value: "all", label: es ? "Todos los estados" : "All statuses", icon: Tag },
                ...activeStatuses.map(s => {
                  const colorHex = ({
                    blue: "#3b82f6", emerald: "#10b981", amber: "#f59e0b", rose: "#f43f5e",
                    purple: "#8b5cf6", cyan: "#06b6d4", slate: "#64748b", orange: "#f97316",
                    indigo: "#6366f1", pink: "#ec4899", teal: "#14b8a6", lime: "#84cc16",
                  })[s.color] || "#64748b";
                  const Icon = s.key === "Pagado" ? CheckCircle2 : Clock3;
                  return { value: s.key, label: s.label, icon: Icon, color: colorHex, dot: colorHex };
                }),
                ...otherStatuses.map(s => ({ value: s, label: tr.statuses?.[s] || s, icon: Clock3, color: "#64748b", dot: "#64748b" })),
              ]}
              minWidth={190}
            />

            <motion.button
              whileHover={{ scale:1.05 }}
              whileTap={{ scale:0.95 }}
              onClick={() => setShowExtraFilters(v => !v)}
              data-testid="toggle-extra-filters"
              title={es ? "Más filtros" : "More filters"}
              className={`p-3 rounded-2xl transition-all relative ${showExtraFilters || filterPackage !== "all" || filterDateFrom || filterDateTo ? "btn-primary text-white shadow-md" : "glass text-slate-600 hover:text-slate-800"}`}
            >
              <SlidersHorizontal size={16} />
              {(filterPackage !== "all" || filterDateFrom || filterDateTo) && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border-2 border-white"></span>
              )}
            </motion.button>
          </div>
        </div>

        {/* Filtros extra (colapsables) */}
        <AnimatePresence>
          {showExtraFilters && (
            <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:"auto" }} exit={{ opacity:0, height:0 }} transition={{ duration:0.25 }}
              className="overflow-hidden">
              <div className="flex flex-col sm:flex-row gap-3 pt-1">
                <div className="flex flex-col gap-1 flex-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-1">{es ? "Paquete" : "Package"}</label>
                  <FancySelect
                    value={filterPackage}
                    onChange={(v) => { setFilterPackage(v); setVisibleCount(12); }}
                    active={filterPackage !== "all"}
                    testId="filter-package"
                    options={[
                      { value: "all", label: es ? "Todos los paquetes" : "All packages", icon: Layers },
                      ...packageOptions.map((p, i) => ({ value: p, label: p, dot: ["#6366f1", "#f59e0b", "#10b981", "#ec4899", "#0ea5e9", "#64748b"][i % 6] })),
                    ]}
                    minWidth={200}
                  />
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-1">{es ? "Desde" : "From"}</label>
                  <input type="date" value={filterDateFrom} onChange={e => { setFilterDateFrom(e.target.value); setVisibleCount(12); }} data-testid="filter-date-from"
                    className="text-sm glass rounded-2xl px-4 py-2.5 bg-transparent text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-(--t-from)/30 font-medium" />
                </div>
                <div className="flex flex-col gap-1 flex-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-1">{es ? "Hasta" : "To"}</label>
                  <input type="date" value={filterDateTo} onChange={e => { setFilterDateTo(e.target.value); setVisibleCount(12); }} data-testid="filter-date-to"
                    className="text-sm glass rounded-2xl px-4 py-2.5 bg-transparent text-slate-700 focus:outline-hidden focus:ring-2 focus:ring-(--t-from)/30 font-medium" />
                </div>
                <div className="flex flex-col gap-1 justify-end">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider px-1 opacity-0">x</label>
                  <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }} onClick={resetFilters} data-testid="reset-filters-btn"
                    className="px-4 py-2.5 rounded-2xl glass text-sm font-bold text-slate-600 hover:bg-red-50 hover:text-red-500 transition-colors">
                    {es ? "Limpiar" : "Clear"}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.4, delay:0.15 }} className="rounded-3xl overflow-hidden">
        {loading ? (
          <div className="py-6 space-y-3 cp-tarda">
            {[...Array(4)].map((_,i) => <div key={i} className="h-20 glass rounded-2xl animate-pulse" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-20 text-center glass rounded-3xl">
            <div className="w-20 h-20 rounded-3xl glass flex items-center justify-center mx-auto mb-4"><Grafico tipo={onlyThisMonth && reservations.length > 0 ? "reserva" : "buscar"} size={40} className="text-indigo-500" /></div>
            <p className="text-slate-500 font-medium">
              {onlyThisMonth && reservations.length > 0 ? (es ? `No hay reservas en ${currentMonthLabel.toLowerCase()}` : `No reservations in ${currentMonthLabel}`) : l.noResults}
            </p>
            {onlyThisMonth && reservations.length > 0 && (
              <button type="button" onClick={() => setFilterMonth("all")} data-testid="show-all-months"
                className="mt-4 px-5 py-2.5 rounded-full btn-primary text-white text-xs font-black">
                {es ? `Ver todas (${reservations.length})` : `See all (${reservations.length})`}
              </button>
            )}
          </div>
        ) : (
          <>
          <div className="flex flex-col gap-2.5" data-testid="reservations-table">
            <AnimatePresence presenceAffectsLayout={false} custom={borrada}>
              {visibleRows.map((r, idx) => (
                <ReservationRow key={r.id} r={r} delay={settled.current ? 0 : Math.min(idx, 6) * 0.04} es={es} tr={tr}
                  statusColors={statusColors} swapNameEventType={swapNameEventType} formatMoney={formatMoney}
                  onOpen={openRow} onPdf={handleDownloadPDF} onDelete={handleDelete} />
              ))}
            </AnimatePresence>
          </div>

          {/* Botón Mostrar más / Mostrar menos */}
          {(hasMore || visibleCount > 12) && (
            <div className="flex items-center justify-center gap-4 py-6">
              {hasMore && (
                <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                  onClick={() => setVisibleCount(v => v + 12)} data-testid="show-more-btn"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full glass text-sm font-bold text-slate-600 hover:bg-white/60 transition-all shadow-xs hover:shadow-md">
                  <ChevronDown size={16} />
                  {es ? `Mostrar más (${filtered.length - visibleCount} restantes)` : `Show more (${filtered.length - visibleCount} remaining)`}
                </motion.button>
              )}
              {visibleCount > 12 && (
                <motion.button whileHover={{ scale:1.03 }} whileTap={{ scale:0.97 }}
                  onClick={() => setVisibleCount(12)} data-testid="show-less-btn"
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full glass text-sm font-bold text-slate-400 hover:bg-white/60 transition-all">
                  <ChevronUp size={16} />
                  {es ? "Mostrar menos" : "Show less"}
                </motion.button>
              )}
            </div>
          )}
          </>
        )}
      </motion.div>

      {showForm && <ReservationForm onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load({ silent: true }); }} />}
    </div>
  );
}
