import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Sparkles, Loader2, RefreshCw, AlertTriangle, ArrowDownCircle, ShieldCheck, PackageCheck } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import { apiMsg } from "@/lib/apiMsg";
import { cancelUpdate, checkGithubUpdates, downloadUpdate, getUpdateProgress, getUpdatesHistory, installUpdate } from "@/lib/api";
import { PENDING_KEY } from "@/components/GithubUpdateNotifier";
import { ReleaseNotes } from "@/components/ReleaseNotes";

function fmtDate(iso) {
  if (!iso) return "";
  try { return new Date(iso).toLocaleDateString("es-GT", { day: "numeric", month: "long", year: "numeric" }); }
  catch { return ""; }
}

const mb = (b) => (b >= 1e8 ? Math.round(b / 1e6) : Math.max(0.1, b / 1e6).toFixed(1));
const eta = (s) => (s == null ? "" : s < 60 ? "menos de un minuto" : s < 3600 ? `unos ${Math.round(s / 60)} min` : `unas ${Math.round(s / 3600)} h`);

/**
 * Actualizaciones de la app instalada. Son dos pasos separados: descargar (en segundo plano, se
 * puede seguir trabajando, cancelar y continuar si se corta) e instalar (cuando el usuario quiera).
 * El estado de la descarga vive en el servidor: salir de esta pantalla no lo pierde.
 */
export default function UpdatesSimple({ localVersion }) {
  const { toast } = useToast();
  const { autoCheckUpdates, changeAutoCheckUpdates } = useSettings();
  const [state, setState] = useState("checking");    // checking | latest | available | downloading | ready | installing | error
  const [info, setInfo] = useState({ version: "", kind: "", size: 0 });
  const [error, setError] = useState("");
  const [errKind, setErrKind] = useState("check");    // check | download | install
  const [progress, setProgress] = useState(null);
  const [history, setHistory] = useState([]);
  const remote = info.version;

  const fail = useCallback((kind, msg) => { setErrKind(kind); setError(msg); setState("error"); }, []);
  // Lo que dice el servidor de la descarga → estado de la pantalla
  const follow = useCallback((p) => {
    setProgress(p);
    if (p.stage === "ready") setState("ready");
    else if (p.stage === "starting" || p.stage === "downloading") setState("downloading");
    else if (p.stage === "error") fail("download", `No se pudo descargar: ${p.error}.`);
    else if (p.stage === "idle") setState("available");
  }, [fail]);

  const check = useCallback(async (refresh = false) => {
    setState("checking"); setError("");
    try {
      const r = await checkGithubUpdates(refresh);
      setInfo({ version: r.remote_version || "", kind: r.kind || "", size: r.size || 0 });
      if (!r.has_updates) setState("latest");
      else if (r.progress?.version === r.remote_version && r.progress.stage !== "error") follow(r.progress);
      else setState("available");
    } catch (e) {
      fail("check", apiMsg(e, "No se pudo revisar. Comprueba tu conexión a internet."));
    }
  }, [follow, fail]);

  useEffect(() => {
    check();
    getUpdatesHistory().then((h) => setHistory((h || []).filter((v) => v.created_at))).catch(() => {});
  }, [check]);

  useEffect(() => {
    if (state !== "downloading") return undefined;
    const t = setInterval(() => { getUpdateProgress().then(follow).catch(() => {}); }, 700);
    return () => clearInterval(t);
  }, [state, follow]);

  const download = async () => {
    try { follow(await downloadUpdate()); } catch (e) { fail("download", apiMsg(e, "No se pudo empezar la descarga.")); }
  };
  const cancel = async () => {
    try { await cancelUpdate(); } catch { /* ya terminó */ }
    setProgress(null); setState("available");
  };
  const install = async () => {
    setState("installing");
    // marca: al volver a abrirse, la app confirma «Se actualizó a la versión X» y muestra las novedades
    try { localStorage.setItem(PENDING_KEY, JSON.stringify({ from: localVersion, to: remote, at: Date.now() })); } catch { /* sin espacio */ }
    try {
      const r = await installUpdate();
      if (!r.restarted) { setState("ready"); toast({ title: "Falta un paso", description: r.message }); }
    } catch (e) {
      // si la app ya se estaba cerrando para instalar, no es un error
      if (!e?.response) return;
      try { localStorage.removeItem(PENDING_KEY); } catch { /* nada */ }
      fail("install", apiMsg(e, "No se pudo instalar la actualización."));
    }
  };

  const light = info.kind === "light";
  const pct = Math.max(3, Math.min(100, Math.round(progress?.percent || 0)));
  const waiting = progress?.message;

  const [showNews, setShowNews] = useState(false);
  const isNew = ["available", "downloading", "ready", "installing"].includes(state) || (state === "error" && errKind !== "check");
  const newsItem = history.find((v) => v.version === (isNew ? remote : localVersion)) || history[0];

  const look = {
    checking: { color: "#94a3b8", icon: <Loader2 size={44} className="animate-spin" />, title: "Buscando…", sub: `Tienes la versión ${localVersion}` },
    latest: { color: "#10b981", icon: <CheckCircle2 size={44} />, title: "Estás al día", sub: `Versión ${localVersion}` },
    available: { color: "#7c3aed", icon: <Sparkles size={44} />, title: "Versión nueva", sub: `Tienes la ${localVersion}. Ya salió la ${remote}.` },
    downloading: { color: "#7c3aed", icon: <span className="text-2xl font-black tabular-nums">{pct}%</span>, title: `Descargando la ${remote}`,
      sub: "Puedes seguir usando la app: la descarga continúa aunque salgas de aquí." },
    ready: { color: "#10b981", icon: <PackageCheck size={44} />, title: `La ${remote} está lista`,
      sub: `La app se cierra y vuelve a abrirse sola en ${light ? "unos segundos" : "menos de un minuto"}.` },
    installing: { color: "#7c3aed", icon: <Loader2 size={44} className="animate-spin" />, title: `Instalando la ${remote}`,
      sub: "La app se cerrará y volverá a abrirse sola. Tus datos ya quedaron guardados." },
    error: { color: "#f59e0b", icon: <AlertTriangle size={44} />, sub: error,
      title: { check: "No se pudo revisar", download: "La descarga se detuvo", install: "No se pudo instalar" }[errKind] },
  }[state];
  const C = 289;   // perímetro del círculo (r = 46)

  return (
    <div className="max-w-md mx-auto space-y-4" data-testid="updates-simple">
      <div className="rounded-[32px] bg-white shadow-xl px-6 py-9 text-center" data-testid={`updates-state-${state}`}>
        <div className="relative mx-auto w-36 h-36 rounded-full flex items-center justify-center" style={{ color: look.color }}>
          <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="46" fill="none" stroke="#e2e8f0" strokeWidth="6" />
            <circle cx="50" cy="50" r="46" fill="none" stroke={look.color} strokeWidth="6" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={state === "downloading" ? C - (C * pct) / 100 : 0}
              style={{ transition: "stroke-dashoffset .5s, stroke .3s" }} />
          </svg>
          {look.icon}
        </div>
        <p className="mt-6 text-3xl font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>{look.title}</p>
        <p className="text-sm text-slate-500 mt-1 wrap-break-word">{look.sub}</p>

        {state === "downloading" && progress && (
          <p className={`mt-3 text-xs font-semibold tabular-nums ${waiting ? "text-amber-700" : "text-slate-500"}`} data-testid="updates-progress" role="status">
            {waiting || [progress.total ? `${mb(progress.downloaded)} de ${mb(progress.total)} MB` : "", progress.speed ? `${mb(progress.speed)} MB/s` : "",
              progress.eta != null && progress.eta > 5 ? `faltan ${eta(progress.eta)}` : ""].filter(Boolean).join(" · ")}
          </p>
        )}

        <div className="mt-6 space-y-2">
          {(state === "available" || (state === "error" && errKind === "download")) && (
            <button type="button" onClick={download} data-testid="updates-download"
              className="w-full py-3.5 rounded-2xl btn-primary text-white font-black flex items-center justify-center gap-2">
              <ArrowDownCircle size={18} /> {state === "error" ? "Continuar la descarga" : "Descargar"}
              {info.size > 0 && <span className="font-bold text-white/80">· {mb(info.size)} MB</span>}
            </button>
          )}
          {(state === "ready" || (state === "error" && errKind === "install")) && (
            <button type="button" onClick={install} data-testid="updates-install"
              className="w-full py-3.5 rounded-2xl btn-primary text-white font-black flex items-center justify-center gap-2">
              <PackageCheck size={18} /> {state === "error" ? "Intentar de nuevo" : "Instalar y volver a abrir"}
            </button>
          )}
          {state === "ready" && <p className="text-[11px] text-slate-500">¿Estás ocupado? Instálala cuando quieras: ya no hay que descargarla otra vez.</p>}
          {state === "downloading" && (
            <button type="button" onClick={cancel} data-testid="updates-cancel"
              className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-sm">Cancelar</button>
          )}
          {(state === "latest" || (state === "error" && errKind === "check")) && (
            <button type="button" onClick={() => check(true)} data-testid="updates-check"
              className="w-full py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-sm flex items-center justify-center gap-2">
              <RefreshCw size={15} /> Buscar de nuevo
            </button>
          )}
        </div>
        {["available", "ready"].includes(state) && (
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck size={13} className="text-emerald-600 shrink-0" /> Tus reservas y ajustes se conservan.
          </p>
        )}

        {newsItem && (
          <button type="button" onClick={() => setShowNews((v) => !v)} data-testid="updates-news-toggle"
            className="mt-4 text-sm font-bold text-indigo-600 hover:text-indigo-800">
            {showNews ? "Ocultar novedades" : "¿Qué hay de nuevo?"}
          </button>
        )}
      </div>

      {showNews && newsItem && (
        <div className="rounded-[28px] bg-white shadow-xl p-5" data-testid="updates-news">
          <div className="flex items-center justify-between gap-3 mb-3">
            <p className="text-lg font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>Novedades de la {newsItem.version}</p>
            <span className="text-xs text-slate-400 shrink-0">{fmtDate(newsItem.created_at)}</span>
          </div>
          <ReleaseNotes body={newsItem.body} />
        </div>
      )}

      <label className="flex items-center justify-center gap-2 text-xs text-slate-500 cursor-pointer select-none">
        <input type="checkbox" checked={!!autoCheckUpdates} onChange={(e) => changeAutoCheckUpdates(e.target.checked)}
          data-testid="auto-check-toggle" className="accent-indigo-600" />
        Avisarme de versiones nuevas al abrir la app
      </label>
    </div>
  );
}

