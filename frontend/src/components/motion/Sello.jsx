// Envuelve un estado («Pagado», «Pendiente») y lo estampa cuando cambia; al abrir la página, quieto.
import { useRef } from "react";

export default function Sello({ de, children, className = "" }) {
  const primero = useRef(de), movido = useRef(false);
  if (primero.current !== de) movido.current = true;
  return <span key={String(de)} className={`inline-block ${movido.current ? "mv-sello" : ""} ${className}`}>{children}</span>;
}
