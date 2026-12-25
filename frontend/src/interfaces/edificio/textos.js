export const cuando = (e, t) => (e.dias === null ? t("Sin fecha", "No date") : e.dias === 0 ? t("Hoy", "Today") : e.dias === 1 ? t("Mañana", "Tomorrow") : e.dias > 0 ? t(`En ${e.dias} días`, `In ${e.dias} days`) : t("Ya pasó", "Done"));
export const estadoDe = (e) => (e.estado === "Cancelado" ? "nada" : e.falta <= 0 ? "listo" : "debe");
/** «Ana Lucía y Diego» → «Ana Lucía»: lo que cabe en la placa de una ventana. */
export const corto = (n) => { const [a, b] = n.split(/\s+(?:y|&|and)\s+/i)[0].split(/\s+/).filter((x) => !/^(de|del|la|las|los|el|the)$/i.test(x)); return !b ? a : `${a} ${b}`.length <= 10 ? `${a} ${b}` : a.length <= 7 ? `${a} ${b[0]}.` : a; };
export const iniciales = (n) => n.split(/\s+/).slice(0, 2).map((x) => x[0]).join("").toUpperCase();
