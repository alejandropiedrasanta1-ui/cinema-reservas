// El candado de la pantalla de bloqueo: un punto por letra, se sacude si falla y se abre al acertar.
import "./escenas.css";
import { A, En } from "./Escena";

export default function Candado({ largo = 0, abierto = false, error = false }) {
  const n = Math.min(12, largo);
  return (
    <svg className={`candado ${error ? "candado-no" : ""}`} viewBox="0 0 160 170" width="150" height="160" aria-hidden="true" data-testid="candado" data-abierto={abierto || undefined}>
      <g className="candado-arco"><path d="M44 80V50a36 36 0 0 1 72 0v30" /></g>
      <rect x="18" y="70" width="124" height="92" rx="20" />
      {n ? Array.from({ length: n }, (_, i) => { const fila = Math.floor(i / 4), enFila = Math.min(4, n - fila * 4), filas = Math.ceil(n / 4); return <En key={i} x={80 + ((i % 4) - (enFila - 1) / 2) * 24} y={117 + (fila - (filas - 1) / 2) * 23}><A c="sale"><circle r="7.5" /></A></En>; })
        : <><circle cx="80" cy="110" r="11" /><path d="M74 113h12l5 26H69z" /></>}
    </svg>
  );
}
