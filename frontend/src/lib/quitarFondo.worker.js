// IA que quita el fondo de una imagen, en un proceso aparte: así la ventana no se congela.
// La foto no sale de la computadora; solo se descarga el modelo (la primera vez).
const LIBRERIA = "https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm";

/** Con qué trabajar: tarjeta gráfica (~0.5 s por foto) o procesador (~15 s). */
async function elegirMotor() {
  const cpu = { device: "cpu", model: "isnet_fp16" };
  try {
    const gpu = await self.navigator.gpu?.requestAdapter();
    if (!gpu || gpu.info?.isFallbackAdapter || gpu.isFallbackAdapter) return cpu;   // gráfica simulada: más lenta
    // sin «shader-f16» el modelo ligero no corre en la gráfica: se usa el completo
    return { device: "gpu", model: gpu.features.has("shader-f16") ? "isnet_fp16" : "isnet" };
  } catch {
    return cpu;
  }
}

self.onmessage = async ({ data: { id, imagen, soloCpu } }) => {
  let motor = { device: "cpu", model: "isnet_fp16" }, calculando = false;
  try {
    if (!soloCpu) motor = await elegirMotor();
    const { removeBackground } = await import(/* @vite-ignore */ LIBRERIA);
    const bajadas = new Map();
    const resultado = await removeBackground(imagen, {
      ...motor,
      output: { format: "image/png" },
      progress: (clave, hecho, total) => {
        if (!clave.startsWith("fetch:")) { calculando = true; return; }
        bajadas.set(clave, [hecho, total]);
        let h = 0, t = 0;
        for (const [a, b] of bajadas.values()) { h += a; t += b; }
        self.postMessage({ id, progreso: t ? Math.round((h / t) * 100) : 0 });
      },
    });
    self.postMessage({ id, resultado });
  } catch (e) {
    const error = String(e?.message || e);
    // ¿falló la gráfica (vale la pena repetir con el procesador) o solo no hay internet?
    self.postMessage({ id, error, fallaGpu: motor.device === "gpu" && (calculando || /session|gpu/i.test(error)) });
  }
};
