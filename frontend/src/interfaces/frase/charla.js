import { createContext, useContext } from "react";

/** {estudio, pila, tipos, hace: {abrir, evento, dia, socio, cobrar, …}}: lo que usan todas las frases, sin pasarlo de mano en mano. */
export const Charla = createContext(null);
export const useCharla = () => useContext(Charla);
