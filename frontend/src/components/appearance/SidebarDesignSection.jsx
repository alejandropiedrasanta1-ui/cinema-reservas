// Apariencia › Menú lateral: 10 diseños (más el de siempre). Cada miniatura es el menú real a
// escala, con el color y el modo que tengas puestos, así lo que ves es lo que queda.
import { memo, useMemo } from "react";
import { Check, PanelLeft } from "lucide-react";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/hooks/use-toast";
import DesignedSidebar, { SIDEBAR_DESIGNS } from "@/components/sidebar/designs";
import { useNavItems } from "@/components/sidebar/navItems";

const SCALE = 0.36, TALL = 600;

function ClassicMini({ items, logo }) {
  return (
    <div className="absolute flex flex-col gap-1.5 bg-white rounded-[28px] shadow-xl p-3" style={{ left: 14, top: 42, width: 226 }}>
      {!logo.hidden && <img src={logo.url || "/logo.png"} alt="" className="mx-auto my-3 object-contain rounded-xl" style={{ height: 44, maxWidth: 130 }} />}
      {items.map((it, i) => (
        <span key={it.path} className={`flex items-center gap-3 px-3 py-2 rounded-2xl text-sm font-semibold ${i === 1 ? "nav-active" : "text-slate-600"}`}>
          <span className="nav-tile grid place-items-center" style={{ "--tile": it.tile, width: 34, height: 34 }} data-active={i === 1 ? "true" : "false"}><it.icon size={16} /></span>{it.label}
        </span>
      ))}
    </div>
  );
}

const Mini = memo(function Mini({ id, items, logo, es, dark }) {
  return (
    <span className="block relative w-full overflow-hidden rounded-2xl" aria-hidden="true"
      style={{ height: TALL * SCALE, background: dark ? "#0f1119" : "linear-gradient(150deg,#eef0fb,#fbeff6)" }}>
      <span className="absolute left-0 top-0 block origin-top-left" style={{ width: `${100 / SCALE}%`, height: TALL, transform: `scale(${SCALE})` }}>
        {/* un poco de página detrás, para ver cómo queda junto al contenido */}
        <span className="absolute block rounded-[24px]" style={{ left: 292, right: 26, top: 34, height: 54, background: dark ? "#1b1e2b" : "#ffffffb8" }} />
        <span className="absolute block rounded-[24px]" style={{ left: 292, right: 26, top: 112, bottom: 34, background: dark ? "#181b26" : "#ffffff8c" }} />
        {id === "clasico" ? <ClassicMini items={items} logo={logo} /> : <DesignedSidebar id={id} items={items} logo={logo} es={es} preview />}
      </span>
    </span>
  );
});

export default function SidebarDesignSection() {
  const { sidebarDesign, changeSidebarDesign, language, darkMode, logoUrl, logoSize, logoHidden } = useSettings();
  const { toast } = useToast();
  const items = useNavItems();
  const es = language !== "en";
  // el mismo objeto mientras no cambie: si no, las 11 miniaturas se redibujaban con cualquier ajuste
  const logo = useMemo(() => ({ url: logoUrl, size: logoSize, hidden: logoHidden }), [logoUrl, logoSize, logoHidden]);
  return (
    <section className="rounded-[28px] bg-white shadow-lg p-5 sm:p-6" data-testid="sidebar-designs" id="menu-lateral">
      <div className="flex items-center gap-3 mb-5">
        <span className="w-10 h-10 rounded-2xl btn-primary text-white grid place-items-center shrink-0"><PanelLeft size={18} /></span>
        <div className="min-w-0">
          <h2 className="text-lg font-black text-slate-900" style={{ fontFamily: "Cabinet Grotesk, sans-serif" }}>{es ? "Menú lateral" : "Side menu"}</h2>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4" role="radiogroup" aria-label={es ? "Diseño del menú lateral" : "Side menu design"}>
        {SIDEBAR_DESIGNS.map((d) => {
          const on = (sidebarDesign || "clasico") === d.id;
          return (
            <div key={d.id} className={`group relative rounded-3xl p-2 transition-[box-shadow,background-color] duration-200 ${on ? "bg-slate-50 shadow-[0_0_0_2.5px_var(--t-from)]" : "hover:bg-slate-50 shadow-[0_0_0_1px_rgb(15_23_42/0.08)]"}`}>
              <Mini id={d.id} items={items} logo={logo} es={es} dark={darkMode} />
              <div className="px-1.5 pt-2.5 pb-1">
                <p className="flex items-center gap-1.5 text-sm font-black text-slate-900">{es ? d.name : d.en}{on && <Check size={15} strokeWidth={3} className="text-(--t-from)" />}</p>
              </div>
              {/* el botón cubre la tarjeta: dentro de un botón no puede ir el menú de muestra */}
              <button type="button" role="radio" aria-checked={on} aria-label={es ? `${d.name}. ${d.desc}` : d.en} data-testid={`sidebar-design-${d.id}`}
                onClick={() => { if (on) return; changeSidebarDesign(d.id); toast({ title: es ? `Menú «${d.name}» puesto` : `“${d.en}” menu applied` }); }}
                className="absolute inset-0 z-10 rounded-3xl cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--t-from)" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
