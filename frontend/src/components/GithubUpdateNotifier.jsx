// Aviso de versión nueva: UNA píldora pequeña que lleva a Actualizaciones (allí se actualiza).
// Antes había un segundo sistema (ventana «Nueva versión disponible» con mensajes técnicos)
// que se mezclaba con la página y confundía. Además, al volver a abrirse la app después de
// actualizar, confirma «Se actualizó a la versión X».
import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, ArrowRight, PackageCheck, PartyPopper } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSettings } from "@/context/SettingsContext";
import { checkGithubUpdates, getGithubConfig, getUpdatesHistory } from "@/lib/api";
import { ReleaseNotes } from "@/components/ReleaseNotes";
import { useToast } from "@/hooks/use-toast";
import { celebrateUpdate } from "@/lib/celebrations";

const POLL_INTERVAL_MS = 5 * 60 * 1000;
const INITIAL_DELAY_MS = 6000;   // después del arranque, para no competir con la carga de datos
const DISMISSED_KEY = "cr_update_dismissed_version";
export const PENDING_KEY = "cr_update_pending";   // { from, to, at }: actualización en curso

export default function GithubUpdateNotifier() {
  const { autoCheckUpdates } = useSettings();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [version, setVersion] = useState("");
  const [ready, setReady] = useState(false);      // ya descargada: solo falta instalarla
  const [news, setNews] = useState(null);         // { version, body }: novedades tras actualizar
  const [hidden, setHidden] = useState("");

  // ── Al abrir: ¿venimos de actualizar? → confirmarlo ──
  useEffect(() => {
    let pending = null;
    try { pending = JSON.parse(localStorage.getItem(PENDING_KEY) || "null"); } catch { /* ignore */ }
    if (!pending) return;
    getGithubConfig().then((c) => {
      const now = c?.local_version || "";
      if (pending.to && now === pending.to) {
        localStorage.removeItem(PENDING_KEY);
        toast({ title: `Cinema Reservas se actualizó a la versión ${now} ✓`, description: "Todo listo. Tus datos están intactos." });
        try { celebrateUpdate?.(); } catch { /* ignore */ }
        getUpdatesHistory().then((h) => {
          const item = (h || []).find((v) => v.version === now);
          if (item?.body) setNews({ version: now, body: item.body });
        }).catch(() => {});
      } else if (Date.now() - (pending.at || 0) > 15 * 60 * 1000) {
        localStorage.removeItem(PENDING_KEY);             // quedó viejo: no insistir
      }
    }).catch(() => {});
  }, [toast]);

  const runCheck = useCallback(async () => {
    try {
      const res = await checkGithubUpdates();
      setVersion(res?.has_updates ? (res.remote_version || "nueva") : "");
      setReady(res?.progress?.stage === "ready");
    } catch { /* sin internet: no se avisa */ }
  }, []);

  useEffect(() => {
    if (!autoCheckUpdates) return undefined;
    let lastCheck = 0;
    const check = () => { lastCheck = Date.now(); runCheck(); };
    const initial = setTimeout(check, INITIAL_DELAY_MS);
    const iv = setInterval(() => { if (!document.hidden) check(); }, POLL_INTERVAL_MS);
    const onFocus = () => { if (Date.now() - lastCheck > 2 * 60 * 1000) check(); };
    window.addEventListener("focus", onFocus);
    return () => { clearTimeout(initial); clearInterval(iv); window.removeEventListener("focus", onFocus); };
  }, [autoCheckUpdates, runCheck]);

  useEffect(() => {
    const handler = () => runCheck();
    window.addEventListener("cp:check-github-updates", handler);
    return () => window.removeEventListener("cp:check-github-updates", handler);
  }, [runCheck]);

  let dismissed = "";
  try { dismissed = localStorage.getItem(DISMISSED_KEY) || ""; } catch { /* ignore */ }
  const show = !!version && !news && dismissed !== version && hidden !== version && pathname !== "/actualizaciones";

  return createPortal(
    <AnimatePresence>
      {news && (
        <motion.div key="upd-news" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-200 grid place-items-center p-4 bg-slate-900/40" onClick={() => setNews(null)}>
          <motion.div initial={{ y: 16, scale: 0.98 }} animate={{ y: 0, scale: 1 }} role="dialog" aria-modal="true" aria-label={`Novedades de la versión ${news.version}`}
            onClick={(e) => e.stopPropagation()} data-testid="update-news"
            className="w-full max-w-md max-h-[80vh] overflow-y-auto rounded-[28px] bg-white shadow-2xl p-6">
            <span className="w-12 h-12 rounded-2xl btn-primary text-white grid place-items-center"><PartyPopper size={22} /></span>
            <p className="mt-4 text-2xl font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>Ya tienes la {news.version}</p>
            <p className="text-sm text-slate-500 mb-4">Esto es lo nuevo:</p>
            <ReleaseNotes body={news.body} />
            <button type="button" autoFocus onClick={() => setNews(null)} data-testid="update-news-close"
              className="mt-6 w-full py-3 rounded-2xl btn-primary text-white font-black">Entendido</button>
          </motion.div>
        </motion.div>
      )}
      {show && (
        <motion.div key="upd-pill" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-4 right-4 z-90 flex items-center gap-1 rounded-full bg-white shadow-xl border border-slate-100 pl-1.5 pr-1.5 py-1.5"
          data-testid="update-pill">
          <button type="button" onClick={() => navigate("/actualizaciones")}
            className="flex items-center gap-2 pl-1 pr-3 py-1 rounded-full hover:bg-slate-50">
            <span className="w-8 h-8 rounded-full btn-primary text-white flex items-center justify-center">{ready ? <PackageCheck size={15} /> : <Sparkles size={15} />}</span>
            <span className="text-left">
              <span className="block text-xs font-black text-slate-900">Versión {version} {ready ? "lista para instalar" : "disponible"}</span>
              <span className="block text-[11px] font-bold text-indigo-600 flex items-center gap-1">{ready ? "Instalar" : "Ver y actualizar"} <ArrowRight size={11} /></span>
            </span>
          </button>
          <button type="button" aria-label="Ocultar aviso" title="Ocultar hasta la próxima versión"
            onClick={() => { try { localStorage.setItem(DISMISSED_KEY, version); } catch { /* ignore */ } setHidden(version); }}
            className="w-7 h-7 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 flex items-center justify-center">
            <X size={14} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
