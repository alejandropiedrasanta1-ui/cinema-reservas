// Qué dibujo y qué color le tocan a cada aviso, según lo que dice. Así los cientos de avisos de la app se cuentan
// con un dibujo sin tener que marcarlos uno por uno (con toast({ grafico: "cobro" }) se puede elegir a mano).
export const COLOR = { violeta: "#6b3bd1", rosa: "#c81f66", verde: "#0b7a63", mango: "#a86400", azul: "#2456c4", rojo: "#c2261d", gris: "#4b4470" };
const REGLAS = [
  ["cobro", "verde", /^[Qq$€]\s?[\d,.]+|pagad|pago|paid|cobr|💰/i],
  ["reserva", "violeta", /reserva creada|reservation created|reserva guardada/i],
  ["equipo", "azul", /socio|equipo| va a |added to|partner/i],
  ["restaurar", "azul", /restaur|deshecho|undone|restablec|reset/i],
  ["borrar", "gris", /elimin|borrad|deleted|removed|quitad|desconect/i],
  ["copia", "verde", /respaldo|copia de seguridad|backup|copia (lista|creada|guardada)/i],
  ["copiar", "violeta", /copiad|copied|portapapeles|pegad|clipboard/i],
  ["sincro", "azul", /sincron|sync|conectad|nube|cloud|al día|más actual/i],
  ["actualizar", "violeta", /actualiz(aci|ó a)|versi[oó]n|update|descarg|download|compil|build/i],
  ["hoja", "violeta", /pdf|excel|export|import|archivo|csv/i],
  ["foto", "rosa", /foto|imagen|image|logo|comprobante/i],
  ["correo", "azul", /correo|gmail|mail|telegram|ntfy|whatsapp|notific|recordatorio|mensaje|aviso/i],
  ["llave", "mango", /licencia|license|contrase|password|clave/i],
  ["meta", "rosa", /meta|goal/i],
  ["estilo", "rosa", /tema|theme|diseño|estilo|interfaz|menú|menu|isla|densidad|ambient|tarjetas|títulos|sidebar|visible|ocult/i],
];
export function dibujoDe({ title, variant, grafico } = {}) {
  if (grafico) return { tipo: grafico, color: COLOR[(REGLAS.find((r) => r[0] === grafico) || [0, "violeta"])[1]] };
  if (variant === "destructive") return { tipo: "error", color: COLOR.rojo };
  const t = typeof title === "string" ? title : "", r = REGLAS.find(([, , re]) => re.test(t));
  return r ? { tipo: r[0], color: COLOR[r[1]] } : { tipo: "bien", color: COLOR.verde };
}
/** Sin signos de fiesta ni palomitas: ya lo dice el dibujo. */
export const limpio = (t) => (typeof t === "string" ? t.replace(/\p{Extended_Pictographic}\uFE0F?|[\u2713\u2714]/gu, "").replace(/^\s*¡(.*)!\s*$/, "$1").replace(/\s{2,}/g, " ").trim() : t);
/** Los pocos momentos que se celebran en grande: {tipo, color, texto} o null. */
export function momentoDe(aviso) {
  if (aviso.variant === "destructive" || typeof document === "undefined" || document.querySelector(".if-main")) return null;      // las interfaces nuevas ya lo cuentan a su manera
  const t = typeof aviso.title === "string" ? aviso.title : "", d = dibujoDe(aviso);
  if (/reserva creada|reservation created/i.test(t)) return { ...d, tipo: "reserva", color: COLOR.violeta, texto: "¡Reservado!", en: "Booked!" };
  if (/marcada como pagada|marked as paid|pago completo/i.test(t)) return { ...d, tipo: "cobro", color: COLOR.verde, texto: "¡Pagado!", en: "Paid!" };
  if (/socio agregado/i.test(t)) return { ...d, tipo: "equipo", color: COLOR.azul, texto: "¡Al equipo!", en: "On the team!" };
  if (/copia (de seguridad )?(completa )?(lista|creada)|respaldo guardado/i.test(t)) return { ...d, tipo: "copia", color: COLOR.verde, texto: "Copiado", en: "Backed up" };
  if (/copia restaurada|datos restaurados|respaldo restaurado/i.test(t)) return { ...d, tipo: "restaurar", color: COLOR.azul, texto: "De vuelta", en: "Restored" };
  return null;
}
