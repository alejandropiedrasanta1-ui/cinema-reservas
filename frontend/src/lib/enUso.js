/** ¿Se está usando la ventana? (visible y con el foco). Lo que solo adorna o consulta «por si acaso»
 *  espera a que vuelvas en vez de gastar batería detrás de otras ventanas. */
export const enUso = () => !document.hidden && document.hasFocus();
