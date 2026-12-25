import { lazy } from "react";

/** Pantalla que se descarga/compila solo cuando se usa. Si falla la carga de un trozo (p. ej. justo
 *  después de actualizar la app), se recarga la ventana una vez para coger la versión nueva. */
export const lazyPage = (loader) => lazy(() => loader().catch((err) => {
  try {
    if (!sessionStorage.getItem("cp_chunk_reload")) {
      sessionStorage.setItem("cp_chunk_reload", "1");
      window.location.reload();
      return new Promise(() => {});
    }
  } catch { /* ignore */ }
  throw err;
}));
