// Secciones del menú, con el orden y los nombres que eligió el usuario (Apariencia › Menú)
import { useMemo } from "react";
import { LayoutDashboard, CalendarDays, SlidersHorizontal, Users, Database, Palette, RefreshCw, Target } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";

export function useNavItems() {
  const { tr, navConfig } = useSettings();
  return useMemo(() => {
    const defs = {
      "/dashboard":       { label: tr.nav.dashboard,                   icon: LayoutDashboard,   tile: "linear-gradient(135deg,#818cf8,#6366f1)" },
      "/calendario":      { label: tr.nav.reservations,                icon: CalendarDays,      tile: "linear-gradient(135deg,#34d399,#059669)" },
      "/socios":          { label: tr.nav.socios || "Socios",          icon: Users,             tile: "linear-gradient(135deg,#f472b6,#db2777)" },
      "/metas":           { label: tr.nav.metas || "Metas",            icon: Target,            tile: "linear-gradient(135deg,#fbbf24,#f59e0b)" },
      "/base-de-datos":   { label: tr.nav.database || "Base de Datos", icon: Database,          tile: "linear-gradient(135deg,#22d3ee,#0891b2)" },
      "/apariencia":      { label: tr.nav.appearance || "Apariencia",  icon: Palette,           tile: "linear-gradient(135deg,#a78bfa,#7c3aed)" },
      "/ajustes":         { label: tr.nav.settings,                    icon: SlidersHorizontal, tile: "linear-gradient(135deg,#94a3b8,#475569)" },
      "/actualizaciones": { label: tr.nav.updates || "Actualizaciones", icon: RefreshCw,        tile: "linear-gradient(135deg,#fb7185,#e11d48)" },
    };
    return (navConfig || Object.keys(defs).map((path) => ({ path, custom: "" })))
      .filter((c) => defs[c.path]).map((c) => ({ path: c.path, ...defs[c.path], label: c.custom || defs[c.path].label }));
  }, [tr, navConfig]);
}
