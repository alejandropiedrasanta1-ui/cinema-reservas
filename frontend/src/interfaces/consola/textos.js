export const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`${e.dias} días`, `${e.dias} days`) : t("Ya pasó", "Done"));
/** De qué color va su luz: verde, ámbar, rojo (ya pasó y debe) o apagada. */
export const estadoDe = (e) => (e.estado === "Cancelado" ? "nada" : e.falta <= 0 ? "listo" : e.pasado ? "tarde" : "debe");
export const iniciales = (n) => n.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
