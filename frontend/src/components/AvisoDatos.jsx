// Avisos sobre los datos que no se pueden pasar por alto:
//  · el disco no deja guardar (lleno, sin permiso): los cambios solo están en memoria.
//  · «solo en la nube» y sin internet al abrir: se trabaja con la copia de esta PC.
import { useEffect, useState } from "react";
import { CloudOff, HardDrive } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { clearApiCache, getStorageModes } from "@/lib/api";

const leerFallo = () => {
  try { return decodeURIComponent(window.__cpGuardadoFallo || ""); } catch { return window.__cpGuardadoFallo || ""; }
};

export default function AvisoDatos() {
  const { language } = useSettings();
  const es = language !== "en";
  const [disk, setDisk] = useState(leerFallo);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const on = () => setDisk(leerFallo());
    window.addEventListener("cp:guardado-fallo", on);
    return () => window.removeEventListener("cp:guardado-fallo", on);
  }, []);

  // con el aviso puesto se pregunta seguido: así desaparece solo cuando se arregla
  useEffect(() => {
    let alive = true, was = false, timer;
    const look = async () => {
      let next = 60000;
      try {
        const st = await getStorageModes();
        if (!alive) return;
        const off = !!st.offline_since;
        if (was && !off) { clearApiCache(); window.location.reload(); return; }   // volvió la nube: se cargan sus datos
        was = off;
        setOffline(off);
        if (off || window.__cpGuardadoFallo) next = 10000;
      } catch { /* de eso avisa ServerStatus */ }
      if (alive) timer = setTimeout(look, next);
    };
    look();
    return () => { alive = false; clearTimeout(timer); };
  }, [disk]);

  if (!disk && !offline) return null;
  const Icon = disk ? HardDrive : CloudOff;
  return (
    <div role="alert" data-testid="aviso-datos"
      className={`mx-4 sm:mx-6 mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${disk ? "bg-rose-50 border-rose-200 text-rose-900" : "bg-amber-50 border-amber-200 text-amber-900"}`}>
      <Icon size={18} className="shrink-0 mt-0.5" />
      <div className="min-w-0">
        <p className="font-black">
          {disk ? (es ? "Tus cambios no se están guardando" : "Your changes are not being saved")
            : (es ? "Sin conexión con tu nube" : "No connection to your cloud")}
        </p>
        <p className="mt-0.5 font-medium">
          {disk
            ? (es ? `Motivo: ${disk}. No cierres la app: soluciónalo y se guardarán solos en unos segundos.` : `Reason: ${disk}. Keep the app open: once fixed, they are saved within seconds.`)
            : (es ? "Trabajas con la copia de esta PC, que puede no estar al día. Lo que crees o cambies se subirá al volver internet." : "You are working with this PC's copy, which may be out of date. What you add or change will be uploaded when the connection returns.")}
        </p>
      </div>
    </div>
  );
}
