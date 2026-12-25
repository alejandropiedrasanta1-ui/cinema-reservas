// Si la app tiene contraseña se recuerda aquí, para abrir ya bloqueada. Antes se veía el Panel un
// instante, hasta que el servidor contestaba que había contraseña.
const CLAVE = "cp_tiene_clave";

const desbloqueada = () => sessionStorage.getItem("cp_app_unlocked") === "true";

export const recordarClave = (tiene) => {
  try { if (tiene) localStorage.setItem(CLAVE, "1"); else localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
};
export const debeBloquear = (tiene) => { try { return !!tiene && !desbloqueada(); } catch { return !!tiene; } };
export const bloqueadaAlAbrir = () => { try { return debeBloquear(localStorage.getItem(CLAVE) === "1"); } catch { return false; } };
