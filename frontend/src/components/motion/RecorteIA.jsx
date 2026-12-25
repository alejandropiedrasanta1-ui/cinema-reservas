// Mientras la IA quita el fondo: la foto que soltaste y una luz que la recorre, dejando ver la cuadrícula detrás.
import { useEffect, useState } from "react";
import "./cima.css";

export default function RecorteIA({ archivo, texto }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    if (!archivo) return undefined;
    const u = URL.createObjectURL(archivo); setSrc(u);
    return () => URL.revokeObjectURL(u);
  }, [archivo]);
  return (
    <div className="recorte" role="status" aria-label={texto} data-testid="recorte-ia">
      {src && <><img src={src} alt="" /><img src={src} alt="" className="recorte-va" /></>}<i />
    </div>
  );
}
