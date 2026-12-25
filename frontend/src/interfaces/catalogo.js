// Interfaces de la app (Apariencia › Interfaz). «clasica» es la de siempre. Las demás cambian la app
// entera: cada una dibuja a su manera la agenda, el equipo y las metas (carpeta con su nombre), y las
// otras páginas se abren con una barra de su estilo (Marco.jsx).
// barra: colores y letra de esa barra. Las fuentes viajan con la app (fuentes.css): sirven sin internet.
const previa = import.meta.glob("./previas/*", { eager: true, import: "default", query: "?url" });
const video = (id) => previa[`./previas/${id}.mp4`], foto = (id) => previa[`./previas/${id}.webp`];

export const INTERFACES = [
  { id: "clasica", name: "Clásica", en: "Classic", desc: "La de siempre: tarjetas de vidrio y menú lateral", descEn: "The usual one: glass cards and side menu" },
  { id: "sala", name: "Sala de edición", en: "Editing room", desc: "Tu mes es una línea de tiempo, con una pista por persona", descEn: "Your month is a timeline, with one track per person",
    barra: { fondo: "#303338", tinta: "#f0efeb", suave: "#a5a9b1", activo: "#f0efeb", activoTinta: "#1d1f22", linea: "#1d1f22", radio: "4px", letra: "'Barlow Semi Condensed', sans-serif" }, carga: () => import("./sala/Sala") },
  { id: "bandas", name: "Bandas", en: "Stripes", desc: "Cada evento es una franja de color que se llena cuando te pagan", descEn: "Each event is a stripe that fills up as you get paid",
    barra: { fondo: "#ffffff", tinta: "#000000", suave: "#000000", activo: "#000000", activoTinta: "#ffffff", linea: "#e6e6e6", radio: "99px", letra: "'Anybody Variable', sans-serif", oscuro: { fondo: "#141414", tinta: "#ffffff", suave: "#ffffff", activo: "#ffffff", activoTinta: "#000000", linea: "#2b2b2b" } }, carga: () => import("./bandas/Bandas") },
  { id: "lente", name: "Lente", en: "Lens", desc: "Gira el anillo para ir de fecha en fecha; se abre según lo cobrado", descEn: "Turn the ring to move between dates; it opens as you get paid",
    barra: { fondo: "#e6eaed", tinta: "#1a2026", suave: "#5f6b75", activo: "#1a2026", activoTinta: "#ffffff", linea: "#c4ccd2", radio: "6px", letra: "'Saira Variable', sans-serif", oscuro: { fondo: "#1c242b", tinta: "#eef1f3", suave: "#93a0aa", activo: "#eef1f3", activoTinta: "#1a2026", linea: "#303a43" } }, carga: () => import("./lente/Lente") },
  { id: "frase", name: "La frase", en: "The sentence", desc: "La app te cuenta tu semana y tú le escribes lo que pasó", descEn: "The app tells you about your week and you type what happened",
    barra: { fondo: "#dfeaf6", tinta: "#10233f", suave: "#51658a", activo: "#10233f", activoTinta: "#ffffff", linea: "#c3d3e8", radio: "14px", letra: "'Onest Variable', sans-serif", oscuro: { fondo: "#13203a", tinta: "#e8f0fb", suave: "#93a7cc", activo: "#e8f0fb", activoTinta: "#10233f", linea: "#24365a" } }, carga: () => import("./frase/Frase") },
  { id: "maqueta", name: "Maqueta 3D", en: "3D model", desc: "El mes en 3D: cada evento es una torre y lo que falta cobrar, cristal", descEn: "The month in 3D: each event is a tower and what is left to collect is glass",
    barra: { fondo: "#c9e6e0", tinta: "#0f3133", suave: "#3c6466", activo: "#ffffff", activoTinta: "#0f3133", linea: "#a9d3cd", radio: "99px", letra: "'M PLUS Rounded 1c', sans-serif", oscuro: { fondo: "#12302f", tinta: "#e4f5f1", suave: "#8fc0b8", activo: "#e4f5f1", activoTinta: "#0f3133", linea: "#1f4745" } }, carga: () => import("./maqueta/Maqueta") },
].map((i) => ({ ...i, video: video(i.id), foto: foto(i.id) }));

export const getInterfaz = (id) => INTERFACES.find((i) => i.id === id) || INTERFACES[0];
