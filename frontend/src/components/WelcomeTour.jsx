import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Grafico from "@/components/motion/Grafico";
import { useSettings } from "@/context/SettingsContext";
import { celebrateTutorial } from "@/lib/celebrations";

// 7 pasos: un dibujo en movimiento y tres palabras; lo demás se aprende tocando
const TOUR_STEPS = [
  { route: "/dashboard", target: null, dibujo: "bien", gradient: "from-purple-500 to-pink-500", title: "¡Bienvenido!" },
  { route: "/calendario", target: '[data-testid="new-event-btn"]', dibujo: "reserva", gradient: "from-amber-500 to-orange-500", title: "Reserva aquí" },
  { route: "/dashboard", target: '[data-testid="monthly-events-banner"]', dibujo: "cobro", gradient: "from-emerald-500 to-teal-500", title: "Tu mes, de un vistazo" },
  { route: "/calendario", target: '[data-testid="calendar-grid"]', dibujo: "meta", gradient: "from-rose-500 to-pink-500", title: "Toca un día" },
  { route: "/socios", target: null, dibujo: "equipo", gradient: "from-sky-500 to-cyan-500", title: "Tu equipo" },
  { route: "/base-de-datos", target: '[data-testid="storage-modes"]', dibujo: "nube", gradient: "from-emerald-500 to-green-500", title: "Aquí o en la nube" },
  { route: "/dashboard", target: null, dibujo: "estilo", gradient: "from-purple-500 to-fuchsia-500", title: "¡A trabajar!" },
];

// Foco visible: en celular un bloque alto (el calendario) no cabe; se resalta solo la parte
// de arriba para dejar sitio a la tarjeta
const maxFocusH = () => window.innerHeight * (window.innerWidth < 640 ? 0.42 : 0.6);
const fitRect = (r) => {
  const top = Math.max(r.top, 8);
  const bottom = Math.min(r.bottom, window.innerHeight - 8);
  return {
    top,
    left: Math.max(r.left, 8),
    width: Math.min(r.width, window.innerWidth - 16),
    height: Math.max(24, Math.min(bottom - top, maxFocusH())),
  };
};

// Rendimiento: sin partículas flotantes ni pulsos infinitos (eran ~35 animaciones a la vez
// durante el tutorial); el aspecto en reposo es el mismo.

export default function WelcomeTour() {
  const { showTour, endTour } = useSettings();
  const navigate = useNavigate();
  const location = useLocation();
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);

  const current = TOUR_STEPS[step];
  const total = TOUR_STEPS.length;

  const locateTarget = useCallback(() => {
    if (!current?.target) { setRect(null); return; }

    const tryLocate = (attempts = 0) => {
      const el = document.querySelector(current.target);
      if (!el) {
        // Reintentar hasta 8 veces con delay creciente
        if (attempts < 8) {
          setTimeout(() => tryLocate(attempts + 1), 200 + attempts * 100);
        } else {
          setRect(null);
        }
        return;
      }

      // Scroll y esperar (lo alto se muestra desde su parte de arriba, bajo la barra superior)
      const tall = el.getBoundingClientRect().height > maxFocusH();
      el.style.scrollMarginTop = "84px";
      el.scrollIntoView({ behavior: "smooth", block: tall ? "start" : "center", inline: "nearest" });

      // Esperar a que termine el scroll (múltiples mediciones)
      let stableCount = 0;
      let lastTop = null;
      const measure = () => {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) {
          // Elemento no visible, seguir esperando
          setTimeout(measure, 100);
          return;
        }
        if (lastTop !== null && Math.abs(r.top - lastTop) < 1) {
          stableCount++;
          if (stableCount >= 2) {
            // Rect estable: mostrarlo
            setRect(fitRect(r));
            return;
          }
        } else {
          stableCount = 0;
        }
        lastTop = r.top;
        setTimeout(measure, 80);
      };
      setTimeout(measure, 500); // esperar inicio del scroll
    };

    tryLocate();
  }, [current]);

  useEffect(() => {
    if (!showTour) return;
    setRect(null);
    if (location.pathname !== current.route) navigate(current.route);
    const t = setTimeout(locateTarget, 550);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, showTour]);

  // Re-localizar target al hacer scroll o resize (spotlight sigue al elemento)
  useEffect(() => {
    if (!showTour || !current?.target) return;
    // El elemento se busca en cada medición: al cambiar de paso la página nueva aún no
    // existía y el foco se quedaba donde terminaba un scroll suave
    let raf = null;
    const measureNow = () => {
      const el = document.querySelector(current.target);
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 4 && r.height > 4) {
        const n = fitRect(r);
        setRect(p => (p && Math.abs(p.top - n.top) < 1 && Math.abs(p.left - n.left) < 1
          && Math.abs(p.width - n.width) < 1 && Math.abs(p.height - n.height) < 1) ? p : n);
      }
    };
    const update = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measureNow);
    };
    const settle = setInterval(measureNow, 400);   // la página termina de cargar o de desplazarse
    window.addEventListener("scroll", update, { passive: true, capture: true });
    window.addEventListener("resize", update);
    return () => {
      clearInterval(settle);
      window.removeEventListener("scroll", update, { capture: true });
      window.removeEventListener("resize", update);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [showTour, current, step]);

  useEffect(() => { if (showTour) setStep(0); }, [showTour]);

  if (!showTour || !current) return null;

  const next = () => {
    if (step < total - 1) {
      setStep(step + 1);
    } else {
      celebrateTutorial();
      setTimeout(() => endTour(), 400);
    }
  };
  const prev = () => { if (step > 0) setStep(step - 1); };

  // Si lo señalado está en la mitad de abajo, la tarjeta va arriba para no taparlo (en
  // celular casi siempre pasa)
  const vh = window.innerHeight;
  const cardOnTop = !!rect && rect.top + rect.height / 2 > vh / 2;
  const isLast = step === total - 1;
  const isFirst = step === 0;

  return createPortal(
    <AnimatePresence>
      <motion.div key="tour" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        className="fixed inset-0 z-200" data-testid="welcome-tour-overlay">

        {/* Backdrop / spotlight */}
        {rect ? (
          <>
            {/* Foco: sigue al elemento sin animar tamaño/posición (la sombra de 9999px es cara de
                redibujar en cada frame) */}
            <div
              className="fixed rounded-2xl pointer-events-none"
              style={{
                top: rect.top - 6, left: Math.max(rect.left - 6, 2), width: Math.min(rect.width + 12, window.innerWidth - 4), height: rect.height + 12,
                boxShadow: "0 0 0 9999px rgba(15,23,42,0.75)",
                border: "3px solid rgba(167,139,250,0.9)",
              }}
            >
              {/* Puntos brillantes en las esquinas */}
              {[[0,0],[100,0],[0,100],[100,100]].map(([x,y], i) => (
                <div
                  key={i}
                  className="absolute w-3 h-3 rounded-full bg-white"
                  style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%,-50%)", boxShadow: "0 0 12px rgba(255,255,255,1)" }}
                />
              ))}
            </div>
            {/* Flecha apuntando al target si está lejos del card */}
            {!cardOnTop && window.innerWidth >= 640 && rect.top + rect.height < vh - 300 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="fixed pointer-events-none z-210"
                style={{
                  top: rect.top + rect.height + 12,
                  left: rect.left + rect.width / 2 - 16,
                }}
              >
                <div className="w-8 h-8 flex items-center justify-center rounded-full bg-linear-to-br from-purple-500 to-pink-500 shadow-2xl"
                  style={{ boxShadow: "0 8px 32px rgba(139,92,246,0.6)" }}>
                  <ArrowRight size={16} className="text-white rotate-90" />
                </div>
              </motion.div>
            )}
          </>
        ) : (
          <div className="fixed inset-0" style={{ background: "radial-gradient(circle at 50% 50%, rgba(15,23,42,0.55) 0%, rgba(15,23,42,0.88) 80%)" }} />
        )}

        {/* Card — épica con gradientes y animaciones */}
        <motion.div
          key={`card-${step}`}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          // centrado con márgenes automáticos: framer-motion usa «transform» para animar y
          // borraba el -translate-x-1/2 (la tarjeta salía corrida y cortada en el celular)
          className="fixed inset-x-0 mx-auto w-[min(500px,calc(100vw-24px))] rounded-3xl overflow-hidden flex flex-col"
          style={{
            ...(cardOnTop
              ? { top: "max(12px, env(safe-area-inset-top))" }
              : { bottom: "max(12px, env(safe-area-inset-bottom))" }),
            maxHeight: "calc(100dvh - 24px)",
            boxShadow: "0 32px 100px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.1)",
          }}
          data-testid="tour-card"
        >
          {/* Header con gradiente dinámico */}
          <div className={`relative bg-linear-to-br ${current.gradient} p-4 sm:p-5 overflow-hidden shrink-0`}>
            {/* Brillos decorativos (quietos, con la opacidad media que tenía la animación) */}
            <div
              className="absolute -top-8 -right-8 w-40 h-40 rounded-full bg-white/20"
              style={{ opacity: 0.4 }}
            />
            <div
              className="absolute -bottom-6 -left-6 w-32 h-32 rounded-full bg-white/15"
              style={{ opacity: 0.3 }}
            />

            <div className="relative flex items-center justify-between mb-3">
              <span className="flex items-center gap-1.5 text-[10px] font-black px-2.5 py-1 rounded-full text-slate-900 bg-white/90">
                {step + 1} / {total}
              </span>
              <button onClick={endTour} data-testid="tour-skip-btn"
                className="flex items-center gap-1 text-[11px] font-bold text-white/80 hover:text-white transition-colors -my-2 -mr-2 px-2 py-2">
                Saltar <X size={13} />
              </button>
            </div>

            <div className="relative flex flex-col items-center gap-2 pb-1 text-center text-white">
              <Grafico key={step} tipo={current.dibujo} size={84} bucle style={{ "--gr-fondo": "transparent" }} />
              <motion.h3 key={`title-${step}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08, duration: 0.2, ease: "easeOut" }}
                className="text-2xl sm:text-3xl font-black leading-tight" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>
                {current.title}
              </motion.h3>
            </div>
          </div>

          {/* Avance y botones */}
          <div className="bg-white p-4 sm:p-5 space-y-3 overflow-y-auto">
            {/* Progress bar con gradiente (transición CSS corta, sin brillo infinito) */}
            <div className="relative h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className={`h-full rounded-full bg-linear-to-r ${current.gradient} transition-[width] duration-300 ease-out`}
                style={{ width: `${((step + 1) / total) * 100}%` }}
              />
            </div>

            {/* Botones */}
            <div className="flex items-center justify-between pt-1">
              <motion.button
                whileHover={{ scale: isFirst ? 1 : 1.05, x: isFirst ? 0 : -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={prev} disabled={isFirst}
                data-testid="tour-prev-btn"
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none transition-colors"
              >
                <ArrowLeft size={13} /> Anterior
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.06, x: 2 }}
                whileTap={{ scale: 0.94 }}
                onClick={next} data-testid="tour-next-btn"
                className={`flex items-center gap-1.5 px-5 py-3 rounded-xl text-white text-xs font-black bg-linear-to-r ${current.gradient} shadow-lg`}
                style={{ boxShadow: "0 8px 24px rgba(139,92,246,0.35)" }}
              >
                {isLast ? (
                  <>
                    <span>🎉</span>
                    ¡Terminar!
                  </>
                ) : (
                  <>Siguiente <ArrowRight size={13} /></>
                )}
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
