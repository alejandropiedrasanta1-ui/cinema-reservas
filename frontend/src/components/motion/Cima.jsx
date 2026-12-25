// El año como una subida: cada mes suma altura y arriba espera la bandera de la meta.
import { useId, useState } from "react";
import "./cima.css";

const LETRAS = { es: "EFMAMJJASOND", en: "JFMAMJJASOND" };

/** meses: [{ month, actual }]; actual: en qué mes vamos (0 = otro año); color: [de, a]. */
export default function Cima({ meses = [], meta = 0, hoy = 0, colores = ["#10b981", "#0d9488"], fmt, nombres = [], es = true }) {
  const id = useId().replace(/[^a-z0-9]/gi, ""), [toca, setToca] = useState(null);
  let suma = 0;
  const alto = meses.map((m) => (suma += m.actual || 0)), tope = Math.max(meta, suma) * 1.04 || 1;
  const x = (i) => ((i + 1) / 12) * 96, y = (v) => 100 - (v / tope) * 92;
  const ultimo = hoy ? hoy - 1 : alto.reduce((u, v, i) => (i && v === alto[i - 1] ? u : i), 0);
  const punto = (i) => `${x(i)},${y(alto[i])}`, ida = ["0,100", ...alto.slice(0, ultimo + 1).map((_, i) => punto(i))], resto = alto.slice(ultimo).map((_, k) => punto(ultimo + k));
  const i = toca ?? ultimo, llego = meta > 0 && suma >= meta;
  if (!suma) return null;
  return (
    <div className="cima" style={{ "--a": colores[0], "--b": colores[1] }} data-testid="cima" onPointerLeave={() => setToca(null)}>
      <div className="cima-cielo">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor={colores[0]} stopOpacity=".12" /><stop offset="1" stopColor={colores[1]} stopOpacity=".42" /></linearGradient></defs>
          <g className="cima-sube" key={`${suma}-${meses.length}`}>
            <polygon points={[...ida, `${x(ultimo)},100`].join(" ")} fill={`url(#${id})`} />
            <polyline points={ida.join(" ")} className="cima-linea" />
          </g>
          {resto.length > 1 && <polyline points={resto.join(" ")} className="cima-falta" />}
        </svg>
        {meta > 0 && <span className="cima-bandera" data-llego={llego || undefined} style={{ top: `${y(meta)}%` }}><svg viewBox="0 0 30 44" aria-hidden="true"><path d="M4 2V44" /><path className="cima-tela" d="M5 3C12 0 17 8 27 4V19C17 23 12 15 5 18Z" /></svg></span>}
        <span className="cima-aqui" style={{ left: `${x(i)}%`, top: `${y(alto[i])}%` }}><b>{fmt ? fmt(toca === null ? alto[i] : meses[i].actual || 0) : alto[i]}</b></span>
      </div>
      <div className="cima-meses">{meses.map((m, k) => <button key={m.month} type="button" data-hoy={k === ultimo || undefined} data-toca={k === toca || undefined} aria-label={`${nombres[k] || k + 1}: ${fmt ? fmt(m.actual || 0) : m.actual}`} onPointerEnter={() => setToca(k)} onFocus={() => setToca(k)} onBlur={() => setToca(null)}>{LETRAS[es ? "es" : "en"][k]}</button>)}</div>
    </div>
  );
}
