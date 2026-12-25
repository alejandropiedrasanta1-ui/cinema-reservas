// Eventos de un día del calendario: se ven todos (la casilla solo enseña 3, y en el celular solo
// los iconos) y se puede crear otra reserva con esa fecha.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion } from "framer-motion";
import { ArrowRight, Plus, X } from "lucide-react";
import { getEventConfig, getEventTypeName, tinta } from "@/lib/eventConfig";

export default function DayPanel({ date, events, es, formatMoney, onOpen, onNew, onClose }) {
  const closeBtn = useRef(null);
  useEffect(() => {
    const before = document.activeElement;
    closeBtn.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); before?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [y, m, d] = date.split("-").map(Number);
  const title = new Date(y, m - 1, d).toLocaleDateString(es ? "es-MX" : "en-US", { weekday: "long", day: "numeric", month: "long" });

  return createPortal(
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}
      className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-slate-900/40"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} data-testid="day-panel">
      <motion.div role="dialog" aria-modal="true" aria-label={title}
        initial={{ opacity: 0, y: 14, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md max-h-[80vh] flex flex-col rounded-[28px] bg-white shadow-2xl">
        <div className="flex items-start gap-3 px-6 pt-5 pb-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-black text-slate-900 first-letter:uppercase" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>{title}</h2>
            <p className="text-xs font-semibold text-slate-500">
              {events.length} {es ? (events.length === 1 ? "evento" : "eventos") : (events.length === 1 ? "event" : "events")}
            </p>
          </div>
          <button ref={closeBtn} type="button" onClick={onClose} aria-label={es ? "Cerrar" : "Close"} data-testid="day-panel-close"
            className="w-9 h-9 -mr-2 rounded-full grid place-items-center text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X size={18} />
          </button>
        </div>
        <ul className="flex-1 overflow-y-auto px-3 pb-2">
          {events.map((ev) => {
            const cfg = getEventConfig(ev.event_type);
            const Icon = cfg.icon;
            const due = (ev.total_amount || 0) - (ev.advance_paid || 0);
            return (
              <li key={ev.id}>
                <button type="button" onClick={() => onOpen(ev.id)} data-testid={`day-event-${ev.id}`}
                  className="w-full flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-slate-50 focus-visible:bg-slate-50">
                  <span className="w-10 h-10 shrink-0 rounded-xl grid place-items-center" style={{ background: `${cfg.fg}18`, color: tinta(cfg.fg) }}><Icon size={17} /></span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-black text-slate-900 truncate">{ev.client_name}</span>
                    <span className="block text-xs font-medium text-slate-500 truncate">
                      {[ev.event_time, getEventTypeName(ev.event_type), ev.package_type, ev.venue].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className={`shrink-0 text-xs font-black ${due > 0.005 ? "text-amber-700" : "text-emerald-700"}`}>
                    {due > 0.005 ? `${es ? "Debe" : "Due"} ${formatMoney(due)}` : (es ? "Pagado" : "Paid")}
                  </span>
                  <ArrowRight size={14} className="shrink-0 text-slate-300" />
                </button>
              </li>
            );
          })}
        </ul>
        <div className="px-6 py-4 border-t border-slate-100">
          <button type="button" onClick={onNew} data-testid="day-panel-new"
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl btn-primary text-white text-sm font-bold">
            <Plus size={16} /> {es ? "Nueva reserva este día" : "New reservation this day"}
          </button>
        </div>
      </motion.div>
    </motion.div>,
    document.body,
  );
}
