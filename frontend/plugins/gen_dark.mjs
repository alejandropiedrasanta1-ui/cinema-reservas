// Genera src/dark.css: el modo oscuro de las clases de color claras que usa la app (cajas pastel,
// blancos translúcidos y textos de color). Se ejecuta solo al compilar (vite.config.mjs), así una
// clase nueva en una pantalla ya sale bien en oscuro sin acordarse de escribir su regla.
import fs from "node:fs"; import path from "node:path";
const HUES = "slate|gray|zinc|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.jsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
const esc = (c) => c.replace(/([/:.[\]])/g, "\\$1");

export function genDark(src) {
  const used = new Set();
  const re = new RegExp(`(?<![\\w-])((?:hover:|focus:|group-hover:)?(?:bg|from|via|to|border|text|ring|divide)-(?:white|(?:${HUES})-(?:50|[1-9]00))(?:/\\d+)?)(?![\\w-])`, "g");
  for (const f of files(src)) for (const m of fs.readFileSync(f, "utf8").matchAll(re)) used.add(m[1]);
  const out = [];
  for (const cls of [...used].sort()) {
    const [, state = "", kind, hue, shade = "", alpha = ""] = /^(hover:|focus:|group-hover:)?(bg|from|via|to|border|text|ring|divide)-([a-z]+)(?:-(\d+))?(?:\/(\d+))?$/.exec(cls) || [];
    if (!kind) continue;
    const n = +shade, a = alpha ? +alpha : 100;
    const sel = state === "group-hover:" ? `[data-dark="true"] .group:hover .${esc(cls)}` : `[data-dark="true"] .${esc(cls)}${state ? ":" + state.slice(0, -1) : ""}`;
    const neutral = /slate|gray|zinc|white/.test(hue);
    // superficies claras (50-200 y blanco) → la misma tinta sobre el fondo oscuro
    const light = hue === "white" || n <= 200;
    const surf = hue === "white" ? (a >= 60 ? "#1b1e2c" : `rgb(255 255 255 / ${(a <= 30 ? a * 0.004 : 0.07).toFixed(3)})`)
      : neutral ? `rgb(148 163 184 / ${(({ 50: 6, 100: 11, 200: 19 })[n] * (a / 100) / 100).toFixed(3)})`
        : `color-mix(in oklab, var(--color-${hue}-500) ${Math.round(({ 50: 15, 100: 22, 200: 32 })[n] * (0.45 + 0.55 * a / 100))}%, transparent)`;
    // .keep-light: adornos blancos sobre color. Los botones redondos de los interruptores siguen blancos
    const keep = hue === "white" ? ":not(.keep-light, .keep-light *, .absolute.rounded-full)" : "";
    if (kind === "bg" && light) out.push(`${sel}${keep} { background-color: ${surf} !important; }`);
    // los degradados que empiezan en blanco translúcido sobre color (brillos) se dejan como están
    if (/from|via|to/.test(kind) && light && !(hue === "white" && a < 40)) out.push(`${sel} { --tw-gradient-${kind}: ${hue === "white" ? "#1b1e2c" : surf} !important; }`);
    if (/border|divide/.test(kind) && light && !(hue === "white" && a < 35)) out.push(`${sel}${kind === "divide" ? " > *" : ""} { border-color: ${neutral ? "rgb(148 163 184 / .17)" : `color-mix(in oklab, var(--color-${hue}-500) 38%, transparent)`} !important; }`);
    if (kind === "text") {
      const c = neutral && n ? { 300: "#66728a", 400: "#8592a9", 500: "#9ba8bd", 600: "#b4bfd1", 700: "#cfd7e4", 800: "#e3e9f2", 900: "#f3f6fb" }[n]
        : hue !== "white" && n >= 500 ? `var(--color-${hue}-${n >= 700 ? 300 : 400})` : "";
      if (c) out.push(`${sel} { color: ${c} !important; }`);
    }
  }
  return `/* Generado por plugins/gen_dark.mjs al compilar: no editar a mano. ${out.length} reglas. */\n${out.join("\n")}\n`;
}

// La piel de las interfaces totales (src/interfaces/base/piel.css): blancos, grises y bordes de las pantallas de
// siempre pasan a los colores --p-… de la interfaz puesta. Va después de dark.css y noche.css y gana a las dos.
export function genPiel(src) {
  const used = new Set(), re = /(?<![\w-])((?:hover:|focus:|group-hover:)?(?:bg|from|via|to|border|text|divide|placeholder)-(?:white|slate-(?:50|[1-9]00))(?:\/\d+)?)(?![\w-])/g;
  for (const f of files(src)) if (!/[\\/]interfaces[\\/]/.test(f)) for (const m of fs.readFileSync(f, "utf8").matchAll(re)) used.add(m[1]);
  const TXT = { 900: "var(--p-tinta)", 800: "var(--p-tinta)", 700: "color-mix(in oklab, var(--p-tinta) 86%, var(--p-carta))", 600: "color-mix(in oklab, var(--p-tinta) 76%, var(--p-carta))", 500: "var(--p-suave)", 400: "var(--p-suave)", 300: "color-mix(in oklab, var(--p-suave) 80%, var(--p-carta))" };
  const out = [];
  for (const cls of [...used].sort()) {
    const [, state = "", kind, hue, shade = "", alpha = ""] = /^(hover:|focus:|group-hover:)?(\w+)-(white|slate)(?:-(\d+))?(?:\/(\d+))?$/.exec(cls) || [];
    if (!kind) continue;
    const n = +shade, a = alpha ? +alpha : 100;
    const sel = state === "group-hover:" ? `[data-piel] .group:hover .${esc(cls)}` : `[data-piel] .${esc(cls)}${state ? `:${state.slice(0, -1)}` : ""}`;
    const fondo = hue === "white" ? (state ? "var(--p-carta2)" : a < 45 ? "color-mix(in oklab, var(--p-tinta) 6%, transparent)" : "var(--p-carta)") : n <= 100 ? "var(--p-carta2)" : n <= 300 ? "color-mix(in oklab, var(--p-tinta) 18%, var(--p-carta))" : "";
    if (kind === "bg" && fondo) out.push(`${sel}:not(.keep-light, .keep-light *, .absolute.rounded-full) { background-color: ${fondo} !important; }`);
    if (kind === "bg" && n >= 800) out.push(`${sel} { background-color: ${a < 100 ? `color-mix(in oklab, var(--p-tinta) ${a}%, transparent)` : "var(--p-tinta)"} !important; }${a < 100 ? "" : `\n${sel}:is(.text-white, .text-white *), ${sel} .text-white { color: var(--p-carta) !important; }`}`);
    if (/from|via|to/.test(kind) && fondo && a >= 45) out.push(`${sel} { --tw-gradient-${kind}: ${fondo} !important; }`);
    if (/border|divide/.test(kind) && (hue === "white" || n <= 300)) out.push(`${sel}${kind === "divide" ? " > *" : ""} { border-color: var(--p-linea) !important; }`);
    if (kind === "text" && hue === "slate" && TXT[n]) out.push(`${sel} { color: ${TXT[n]} !important; }`);
  }
  return `/* Generado por plugins/gen_dark.mjs al compilar: no editar a mano. ${out.length} reglas. */\n${out.join("\n")}\n`;
}

export default function darkPlugin() {
  const pone = (p, css) => { if (!fs.existsSync(p) || fs.readFileSync(p, "utf8") !== css) fs.writeFileSync(p, css); };
  const run = (root) => { const src = path.join(root, "src"); pone(path.join(src, "dark.css"), genDark(src)); pone(path.join(src, "interfaces/base/piel.gen.css"), genPiel(src)); };
  let root = process.cwd();
  return { name: "cr-modo-oscuro", enforce: "pre", configResolved(c) { root = c.root; run(root); }, handleHotUpdate({ file }) { if (/\.jsx?$/.test(file)) run(root); } };
}
