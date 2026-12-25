// La pregunta se dibuja en components/motion/Confirmar.jsx, montada una sola vez en App. Si aún no lo está
// (o falla), se usa la del navegador: nunca se borra nada sin preguntar.
let escucha = null;
export const escucharPreguntas = (f) => { escucha = f; return () => { if (escucha === f) escucha = null; }; };
/** @returns {Promise<boolean>} */
export const confirmar = (q) => (escucha ? new Promise((responde) => escucha({ ...q, responde })) : Promise.resolve(window.confirm([q.titulo, q.detalle].filter(Boolean).join("\n"))));
