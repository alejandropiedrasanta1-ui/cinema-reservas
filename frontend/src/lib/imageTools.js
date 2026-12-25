// Herramientas de imagen en el navegador (sin servidor):
//  - shrinkImage: achica una foto antes de subirla (menos espacio en la base y en la nube).
//  - removeBackground: quita el fondo (IA en este equipo, ver quitarFondo.worker.js).

const loadImg = (src) => new Promise((ok, fail) => {
  const im = new Image();
  im.onload = () => ok(im);
  im.onerror = () => fail(new Error("No se pudo leer la imagen."));
  im.src = src;
});

/** Devuelve un File más liviano (máx. `max` px de lado). PNG si se pide conservar transparencia. */
export async function shrinkImage(file, { max = 640, keepAlpha = false, quality = 0.86, alphaType = "image/png" } = {}) {
  if (!file || !file.type?.startsWith("image/")) throw new Error("Elige una imagen (JPG, PNG o WEBP).");
  if (file.type === "image/gif") return file;
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url);
    const scale = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
    const w = Math.round(im.naturalWidth * scale), h = Math.round(im.naturalHeight * scale);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const ctx = c.getContext("2d");
    if (!keepAlpha) { ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(im, 0, 0, w, h);
    const type = keepAlpha ? alphaType : "image/jpeg";
    const blob = await new Promise((ok) => c.toBlob(ok, type, quality));
    if (!blob) return file;
    const name = (file.name || "imagen").replace(/\.\w+$/, "") + (blob.type === "image/webp" ? ".webp" : keepAlpha ? ".png" : ".jpg");
    return new File([blob], name, { type: blob.type || type });   // sin WebP (Mac) el navegador entrega PNG
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Recorta los bordes transparentes (después de quitar el fondo) para que el objeto llene el espacio. */
export async function trimTransparent(file, pad = 8) {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImg(url);
    const c = document.createElement("canvas");
    c.width = im.naturalWidth; c.height = im.naturalHeight;
    const ctx = c.getContext("2d");
    ctx.drawImage(im, 0, 0);
    const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
    let x0 = width, y0 = height, x1 = -1, y1 = -1;
    for (let y = 0; y < height; y += 2) {
      for (let x = 0; x < width; x += 2) {
        if (data[(y * width + x) * 4 + 3] > 16) {
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
      }
    }
    if (x1 < 0) return file;
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(width - 1, x1 + pad); y1 = Math.min(height - 1, y1 + pad);
    const out = document.createElement("canvas");
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    const blob = await new Promise((ok) => out.toBlob(ok, "image/png"));
    return blob ? new File([blob], file.name.replace(/\.\w+$/, "") + ".png", { type: "image/png" }) : file;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Proceso de la IA: se reutiliza entre fotos y se cierra solo al rato (el modelo ocupa
// cientos de MB de memoria).
const REPOSO_IA_MS = 90_000;
let ia = null, iaSoloCpu = false, iaCierre = 0, iaId = 0, iaTurno = Promise.resolve();

function cerrarIA() {
  clearTimeout(iaCierre);
  ia?.terminate();
  ia = null;
}

function pedirIA(imagen, onProgress) {
  clearTimeout(iaCierre);
  ia ||= new Worker(new URL("./quitarFondo.worker.js", import.meta.url), { type: "module" });
  const proceso = ia, id = ++iaId;
  return new Promise((ok, fail) => {
    proceso.onmessage = ({ data }) => {
      if (data.id !== id) return;
      if (data.progreso != null) onProgress?.(data.progreso);
      else if (data.resultado) ok(data.resultado);
      else fail(Object.assign(new Error(data.error), { fallaGpu: data.fallaGpu }));
    };
    proceso.onerror = (e) => fail(new Error(e.message || "No se pudo abrir la IA."));
    proceso.postMessage({ id, imagen, soloCpu: iaSoloCpu });
  });
}

/**
 * Quita el fondo de una imagen con IA en este equipo (gratis, sin enviar la foto a ningún
 * servidor). Usa la tarjeta gráfica si se puede y, si falla, el procesador. El modelo viene con el
 * programa: onProgress(0..100) es el avance al leerlo del disco.
 */
export function removeBackground(file, onProgress) {
  // un GIF perdería la animación y un SVG ya viene recortado: se usan tal cual
  if (/gif|svg/i.test(file.type)) return Promise.reject(new Error("Este tipo de imagen se usa tal cual."));
  const trabajo = async () => {
    try {
      // 1600 px bastan (la IA mira la foto a 1024): una de 12 MP tardaba y ocupaba mucho más
      const imagen = await shrinkImage(file, { max: 1600, keepAlpha: file.type !== "image/jpeg", quality: 0.92 });
      let blob;
      for (let intento = 1; !blob; intento++) {
        try {
          blob = await pedirIA(imagen, onProgress);
        } catch (e) {
          cerrarIA();                     // se repite con un proceso nuevo: en Mac la primera lectura a veces se corta
          if (e.fallaGpu) iaSoloCpu = true;   // esta gráfica no puede: el resto de la sesión, con el procesador
          if (intento === 3) throw e;
          await new Promise((ok) => setTimeout(ok, 400));
        }
      }
      return new File([blob], (file.name || "imagen").replace(/\.\w+$/, "") + "-sin-fondo.png", { type: "image/png" });
    } finally {
      clearTimeout(iaCierre);
      iaCierre = setTimeout(cerrarIA, REPOSO_IA_MS);
    }
  };
  const turno = iaTurno.then(trabajo);    // de una en una
  iaTurno = turno.catch(() => {});
  return turno;
}
