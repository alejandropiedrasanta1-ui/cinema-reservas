// IA que quita el fondo de una imagen, en un proceso aparte: así la ventana no se congela.
// Todo viene con el programa (carpeta «ia», la sirve app.py en /api/ia): ni baja nada ni saca la foto del equipo.
// Modelo ISNet (Apache 2.0) sobre ONNX Runtime Web (MIT): ver constructor_instalador/ia.
const IA = new URL("/api/ia/", self.location.origin).href, LADO = 1024;
let listo = null;          // { ort, sesion, gpu }: se reutiliza entre fotos

/** ¿Hay una tarjeta gráfica de verdad (~0.5 s por foto)? Si no, el procesador (~15 s). */
async function hayGrafica() {
  try {
    const g = await self.navigator.gpu?.requestAdapter({ powerPreference: "high-performance" });
    return !!g && !g.info?.isFallbackAdapter && !g.isFallbackAdapter && g.limits.maxStorageBufferBindingSize >= 128 * 2 ** 20;
  } catch { return false; }
}

async function leerModelo(avisa) {
  const r = await fetch(IA + "isnet.onnx");
  if (!r.ok) throw new Error("falta la IA en este equipo");
  const total = +r.headers.get("content-length") || 0, partes = [];
  let hecho = 0;
  for (const lector = r.body.getReader(); ;) {
    const { done, value } = await lector.read();
    if (done) break;
    partes.push(value); hecho += value.length;
    if (total) avisa(Math.round((hecho / total) * 100));
  }
  return new Uint8Array(await new Blob(partes).arrayBuffer());
}

async function preparar(soloCpu, avisa) {
  const gpu = !soloCpu && (await hayGrafica());
  if (listo && listo.gpu === gpu) return listo;
  const [ort, modelo] = await Promise.all([import(/* @vite-ignore */ IA + "ort.webgpu.min.mjs"), leerModelo(avisa)]);
  ort.env.wasm.wasmPaths = IA;
  ort.env.logLevel = "error";
  listo = { ort, gpu, sesion: null };
  listo.sesion = await ort.InferenceSession.create(modelo, { executionProviders: gpu ? ["webgpu", "wasm"] : ["wasm"], graphOptimizationLevel: "all" });
  return listo;
}

/** La foto a 1024 × 1024 en tres planos, entre -0.5 y 0.5 (como se entrenó el modelo). */
function entrada(foto) {
  const x = new OffscreenCanvas(LADO, LADO).getContext("2d", { willReadFrequently: true });
  x.imageSmoothingQuality = "high";
  x.fillStyle = "#fff"; x.fillRect(0, 0, LADO, LADO);
  x.drawImage(foto, 0, 0, LADO, LADO);
  const d = x.getImageData(0, 0, LADO, LADO).data, n = LADO * LADO, t = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) { t[i] = d[i * 4] / 255 - 0.5; t[n + i] = d[i * 4 + 1] / 255 - 0.5; t[2 * n + i] = d[i * 4 + 2] / 255 - 0.5; }
  return t;
}

/** Aplica la máscara (0 a 1) como transparencia sobre la foto a su tamaño. */
async function recortar(foto, mascara) {
  let min = Infinity, max = -Infinity;
  for (const v of mascara) { if (v < min) min = v; if (v > max) max = v; }
  const k = 255 / (max - min || 1), m = new ImageData(LADO, LADO);
  for (let i = 0; i < mascara.length; i++) m.data[i * 4 + 3] = (mascara[i] - min) * k;
  const chica = new OffscreenCanvas(LADO, LADO); chica.getContext("2d").putImageData(m, 0, 0);
  const c = new OffscreenCanvas(foto.width, foto.height), x = c.getContext("2d");
  x.imageSmoothingQuality = "high";
  x.drawImage(foto, 0, 0);
  x.globalCompositeOperation = "destination-in";
  x.drawImage(chica, 0, 0, foto.width, foto.height);
  return c.convertToBlob({ type: "image/png" });
}

self.onmessage = async ({ data: { id, imagen, soloCpu } }) => {
  let gpu = false;
  try {
    const foto = await createImageBitmap(imagen);
    const { ort, sesion, gpu: g } = await preparar(soloCpu, (progreso) => self.postMessage({ id, progreso }));
    gpu = g;
    self.postMessage({ id, progreso: 100 });
    const { [sesion.outputNames[0]]: r } = await sesion.run({ [sesion.inputNames[0]]: new ort.Tensor("float32", entrada(foto), [1, 3, LADO, LADO]) });
    const mascara = await r.getData();
    if (!Number.isFinite(mascara[0])) throw new Error("la gráfica devolvió un resultado vacío");
    self.postMessage({ id, resultado: await recortar(foto, mascara) });
    r.dispose(); foto.close();
  } catch (e) {
    const falla = gpu || !!listo?.gpu;                 // ¿falló la gráfica? Vale la pena repetir con el procesador
    listo = null;
    self.postMessage({ id, error: String(e?.message || e), fallaGpu: falla });
  }
};
