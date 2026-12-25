// Antes de irse de una pantalla con algo sin guardar, se pregunta. La ficha pone la guardia; quien navega la consulta.
let guardia = null;
export const ponGuardia = (fn) => { guardia = fn; return () => { if (guardia === fn) guardia = null; }; };
export const puedeSalir = async () => (guardia ? !!(await guardia()) : true);
