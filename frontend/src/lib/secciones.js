// Las tarjetas de Ajustes (SectionShell) se apuntan aquí cuando una interfaz las quiere como pestañas. null = tarjetas de siempre.
import { createContext } from "react";

export const SeccionesContext = createContext(null);      // { activa, registra({ id, titulo, Icono }) }
