// Interfaces de la app (Apariencia › Interfaz). «clasica» es la de siempre. Las demás cambian la app
// entera: cada una dibuja a su manera la agenda, el equipo y las metas (carpeta con su nombre), y las
// otras páginas se abren con una barra de su estilo (Marco.jsx).
// barra: colores y letra de esa barra. piel: con qué se visten esas páginas (base/piel.css). Las fuentes viajan con la app (fuentes.css): sirven sin internet.
import sala from "./sala/piel";
import bandas from "./bandas/piel";
import lente from "./lente/piel";
import frase from "./frase/piel";
import maqueta from "./maqueta/piel";
import salidas from "./salidas/piel";
import comandas from "./comandas/piel";
import orbita from "./orbita/piel";
import baraja from "./baraja/piel";
import consola from "./consola/piel";
import jardin from "./jardin/piel";
import edificio from "./edificio/piel";
import vinetas from "./vinetas/piel";
import gravedad from "./gravedad/piel";
import formas from "./formas/piel";

const previa = import.meta.glob("./previas/*", { eager: true, import: "default", query: "?url" });
const video = (id) => previa[`./previas/${id}.mp4`], foto = (id) => previa[`./previas/${id}.webp`];

export const INTERFACES = [
  { id: "clasica", name: "Clásica", en: "Classic", desc: "La de siempre: tarjetas de vidrio y menú lateral", descEn: "The usual one: glass cards and side menu" },
  { id: "sala", name: "Sala de edición", en: "Editing room", desc: "Tu mes es una línea de tiempo, con una pista por persona", descEn: "Your month is a timeline, with one track per person",
    barra: { fondo: "#303338", tinta: "#f0efeb", suave: "#a5a9b1", activo: "#f0efeb", activoTinta: "#1d1f22", linea: "#1d1f22", radio: "4px", letra: "'Barlow Semi Condensed', sans-serif" }, piel: sala, carga: () => import("./sala/Sala") },
  { id: "bandas", name: "Bandas", en: "Stripes", desc: "Cada evento es una franja de color que se llena cuando te pagan", descEn: "Each event is a stripe that fills up as you get paid",
    barra: { fondo: "#ffffff", tinta: "#000000", suave: "#000000", activo: "#000000", activoTinta: "#ffffff", linea: "#e6e6e6", radio: "99px", letra: "'Anybody Variable', sans-serif", oscuro: { fondo: "#141414", tinta: "#ffffff", suave: "#ffffff", activo: "#ffffff", activoTinta: "#000000", linea: "#2b2b2b" } }, piel: bandas, carga: () => import("./bandas/Bandas") },
  { id: "lente", name: "Lente", en: "Lens", desc: "Gira el anillo para ir de fecha en fecha; se abre según lo cobrado", descEn: "Turn the ring to move between dates; it opens as you get paid",
    barra: { fondo: "#e6eaed", tinta: "#1a2026", suave: "#5f6b75", activo: "#1a2026", activoTinta: "#ffffff", linea: "#c4ccd2", radio: "6px", letra: "'Saira Variable', sans-serif", oscuro: { fondo: "#1c242b", tinta: "#eef1f3", suave: "#93a0aa", activo: "#eef1f3", activoTinta: "#1a2026", linea: "#303a43" } }, piel: lente, carga: () => import("./lente/Lente") },
  { id: "frase", name: "La frase", en: "The sentence", desc: "La app te cuenta tu semana y tú le escribes lo que pasó", descEn: "The app tells you about your week and you type what happened",
    barra: { fondo: "#dfeaf6", tinta: "#10233f", suave: "#51658a", activo: "#10233f", activoTinta: "#ffffff", linea: "#c3d3e8", radio: "14px", letra: "'Onest Variable', sans-serif", oscuro: { fondo: "#13203a", tinta: "#e8f0fb", suave: "#93a7cc", activo: "#e8f0fb", activoTinta: "#10233f", linea: "#24365a" } }, piel: frase, carga: () => import("./frase/Frase") },
  { id: "maqueta", name: "Maqueta 3D", en: "3D model", desc: "El mes en 3D: cada evento es una torre y lo que falta cobrar, cristal", descEn: "The month in 3D: each event is a tower and what is left to collect is glass",
    barra: { fondo: "#c9e6e0", tinta: "#0f3133", suave: "#3c6466", activo: "#ffffff", activoTinta: "#0f3133", linea: "#a9d3cd", radio: "99px", letra: "'M PLUS Rounded 1c', sans-serif", oscuro: { fondo: "#12302f", tinta: "#e4f5f1", suave: "#8fc0b8", activo: "#e4f5f1", activoTinta: "#0f3133", linea: "#1f4745" } }, piel: maqueta, carga: () => import("./maqueta/Maqueta") },
  // ── totales: dibujan todas las páginas. piel = colores, letra y formas que toman también Ajustes, Datos, las ventanas… (base/piel.css)
  { id: "salidas", name: "Salidas", en: "Departures", total: true, desc: "Tu agenda en un tablero de aeropuerto; cada reserva es un pase de abordar", descEn: "Your calendar on an airport board; every booking is a boarding pass", piel: salidas, carga: () => import("./salidas/Salidas") },
  { id: "comandas", name: "Comandas", en: "Order tickets", total: true, desc: "Cada evento es un papel colgado; pasa de riel cuando te pagan", descEn: "Each event is a hanging ticket; it changes rail when you get paid", piel: comandas, carga: () => import("./comandas/Comandas") },
  { id: "orbita", name: "Órbita", en: "Orbit", total: true, desc: "Hoy es el sol y tus eventos giran alrededor: el más cercano es el próximo", descEn: "Today is the sun and your events orbit it: the closest is next", piel: orbita, carga: () => import("./orbita/Orbita") },
  { id: "baraja", name: "Baraja", en: "Deck", total: true, desc: "Tus eventos son cartas: abre la mano, voltea una y cobra", descEn: "Your events are cards: fan them out, flip one and get paid", piel: baraja, carga: () => import("./baraja/Baraja") },
  { id: "consola", name: "Consola", en: "Mixer", total: true, desc: "Una mesa de mezclas: sube el control de cada evento para cobrar", descEn: "A mixing desk: push each event's fader up to get paid", piel: consola, carga: () => import("./consola/Consola") },
  { id: "jardin", name: "Jardín", en: "Garden", total: true, desc: "Cada evento es una planta que crece con cada pago y florece al completarlo", descEn: "Each event is a plant that grows with every payment and blooms when complete", piel: jardin, carga: () => import("./jardin/Jardin") },
  { id: "edificio", name: "Edificio", en: "Building", total: true, desc: "Cada día es una ventana; se enciende cuando hay evento", descEn: "Every day is a window; it lights up when there is an event", piel: edificio, carga: () => import("./edificio/Edificio") },
  { id: "vinetas", name: "Viñetas", en: "Comic", total: true, desc: "Tu mes contado como un cómic, con su acción y sus globos", descEn: "Your month told as a comic, with action and speech bubbles", piel: vinetas, carga: () => import("./vinetas/Vinetas") },
  { id: "gravedad", name: "Gravedad", en: "Gravity", total: true, desc: "Burbujas que caen, chocan y se llenan con lo que te pagan", descEn: "Bubbles that fall, bump and fill up as you get paid", piel: gravedad, carga: () => import("./gravedad/Gravedad") },
  { id: "formas", name: "Formas", en: "Shapes", total: true, desc: "Un cartel de círculos, arcos y barras que se mueve con tus eventos", descEn: "A poster of circles, arcs and bars that moves with your events", piel: formas, carga: () => import("./formas/Formas") },
].map((i) => ({ ...i, video: video(i.id), foto: foto(i.id) }));

export const getInterfaz = (id) => INTERFACES.find((i) => i.id === id) || INTERFACES[0];
