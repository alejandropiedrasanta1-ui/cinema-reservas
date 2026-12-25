import { EscenaActualizar } from "@/components/motion/escenas/Datos";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ArrowDownCircle, PackageCheck } from "lucide-react";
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
      const m = apiMsg(e, "Comprueba tu conexión a internet.");
      fail("check", /40[39]|429|rate/i.test(m) ? "Prueba otra vez en unos minutos." : m);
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

  // si a los 75 s sigue abierta, no se pudo cerrar sola: ya está instalada y solo falta abrirla de nuevo
  useEffect(() => {
    if (state !== "installing") return undefined;
    const t = setTimeout(() => setState("reopen"), 75000);
    return () => clearTimeout(t);
  }, [state]);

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
  const isNew = ["available", "downloading", "ready", "installing", "reopen"].includes(state) || (state === "error" && errKind !== "check");
  const newsItem = history.find((v) => v.version === (isNew ? remote : localVersion)) || history[0];

  const look = {
    checking: { title: "Buscando", sub: `Tienes la versión ${localVersion}` },
    latest: { title: "Al día", sub: `Versión ${localVersion}` },
    available: { title: "Versión nueva", sub: `${localVersion} → ${remote}` },
    downloading: { title: `Descargando la ${remote}`,
      sub: "Sigue usando la app" },
    ready: { title: `La ${remote} está lista`,
      sub: light ? "Se reinicia en segundos" : "Se reinicia en un minuto" },
    installing: { title: `Instalando la ${remote}`,
      sub: "Vuelve sola en un momento" },
    reopen: { title: "Ciérrala y ábrela", sub: `La ${remote} ya está instalada` },
    error: { sub: error,
      title: { check: "No se pudo revisar", download: "La descarga se detuvo", install: "No se pudo instalar" }[errKind] },
  }[state];

  return (
    <div className="max-w-xl mx-auto space-y-4" data-testid="updates-simple">
      <div className="rounded-[32px] bg-white shadow-xl px-5 pt-5 pb-7 text-center" data-testid={`updates-state-${state}`}>
        <EscenaActualizar estado={state === "reopen" ? "latest" : state} pct={pct} />
        {state === "downloading" && <p className="proceso-num text-5xl! text-slate-900">{pct}%</p>}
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
       Avisarme de versiones nuevas      </label>
    </div>
  );
}

