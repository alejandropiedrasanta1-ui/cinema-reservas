import { createElement, lazy, useState } from "react";

/** Recuerda lo ya descargado: la pantalla se pinta en el acto, sin los 300 ms que espera React la primera vez. */
export const conMemoria = (loader) => {
  const carga = () => loader().then((m) => { carga.modulo = m; return m; });
  return carga;
};

/** Pantalla que se descarga/compila solo cuando se usa. Si falla la carga de un trozo (p. ej. justo
 *  después de actualizar la app), se recarga la ventana una vez para coger la versión nueva. */
export const lazyPage = (loader) => {
  const Perezosa = lazy(() => loader().catch((err) => {
    try {
      if (!sessionStorage.getItem("cp_chunk_reload")) {
        sessionStorage.setItem("cp_chunk_reload", "1");
        window.location.reload();
        return new Promise(() => {});
      }
    } catch { /* ignore */ }
    throw err;
  }));
  return function Pantalla(props) {
    const [Cual] = useState(() => loader.modulo?.default || Perezosa);      // se decide al montar: cambiarla después perdería su estado
    return createElement(Cual, props);
  };
};
