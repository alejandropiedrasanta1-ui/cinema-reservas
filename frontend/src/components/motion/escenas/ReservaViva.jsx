// La reserva se dibuja mientras se llena: cada dato que pones enciende su pieza (cliente, fecha, hora, lugar, equipo y pago).
import "./escenas.css";
import { memo } from "react";
import { A, En } from "./Escena";

const Pieza = ({ x, si, clave, color, children }) => (
  <En x={x} y={30} escala={si ? 1 : 0.82} className={si ? "" : "viva-no"} style={{ color }}><g key={si ? `s${clave ?? ""}` : "n"}><A c={si ? "sale" : "ve"}>{children}</A></g></En>
);

export default memo(function ReservaViva({ cliente = "", fecha = "", hora = "", lugar = false, equipo = 0, pagado = 0, color }) {
  const dia = fecha ? Number(fecha.slice(8, 10)) : 0, [h, m] = hora ? hora.split(":").map(Number) : [10, 10], p = Math.max(0, Math.min(100, pagado)), c = 2 * Math.PI * 19;
  return (
    <svg className="viva" viewBox="0 0 324 60" aria-hidden="true" data-testid="reserva-viva">
      <path d="M24 30H300" className="viva-hilo" />
      <Pieza x={27} si={!!cliente} color={color}><circle r="24" className="viva-f" /><circle cy="-6" r="7.500" className="viva-t" /><path d="M-13 14a13 11 0 0 1 26 0z" className="viva-t" /></Pieza>
      <Pieza x={81} si={!!dia} clave={fecha} color={color}><rect x="-22" y="-22" width="44" height="45" rx="10" className="viva-f" /><path d="M-11-27v9M11-27v9" className="viva-l" /><rect x="-16" y="-10" width="32" height="27" rx="5" className="viva-t" /><text y="4.500" className="viva-n">{dia || ""}</text></Pieza>
      <Pieza x={135} si={!!hora} color={color}><circle r="24" className="viva-f" /><circle r="17" className="viva-t" /><g className="viva-aguja" style={{ transform: `rotate(${(h % 12) * 30 + m / 2}deg)` }}><path d="M0 0V-8" /></g><g className="viva-aguja" style={{ transform: `rotate(${h * 360 + m * 6}deg)` }}><path d="M0 0V-12" /></g></Pieza>
      <Pieza x={189} si={lugar} color={color}><path d="M0 25C-14 9-19 2-19-6a19 19 0 0 1 38 0C19 2 14 9 0 25z" className="viva-f" /><circle cy="-6" r="7.500" className="viva-t" /></Pieza>
      <Pieza x={243} si={equipo > 0} clave={equipo} color={color}><rect x="-24" y="-15" width="48" height="33" rx="9" className="viva-f" /><path d="M-9-15l4-8H5l4 8z" className="viva-f" /><circle cy="2" r="10" className="viva-t" /><text y="3" className="viva-n" fontSize="12">{equipo || ""}</text></Pieza>
      <Pieza x={297} si={p > 0} color={color}><circle r="24" className="viva-f" opacity=".25" /><circle r="19" className="viva-anillo" strokeDasharray={c} style={{ strokeDashoffset: c * (1 - p / 100) }} /><path d={p >= 100 ? "M-8 0l6 6L9-6" : "M0-8V8M-5-4H3a3 3 0 0 1 0 6h-6a3 3 0 0 0 0 6h8"} className="viva-l" transform={p >= 100 ? undefined : "scale(.86)"} /></Pieza>
    </svg>
  );
});
