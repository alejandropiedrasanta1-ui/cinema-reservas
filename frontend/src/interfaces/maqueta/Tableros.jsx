// Las piezas de la maqueta: cajas de CSS 3D, torres y los tres tableros (mes, metas y equipo).
// El suelo es UNA sola lámina con todas las losas pintadas; en 3D de verdad solo van las torres.
import { memo, useLayoutEffect, useRef, useState } from "react";
import { LOSA, LOSA_G, PASO, PASO_G } from "./geo";
import { menosMovimiento } from "./ayudas";

/** Pieza que entra animada al aparecer, salvo si ya estaba ahí al volver de otra página. Se decide una vez: si el
 *  atributo cambiara después, la animación volvería a empezar. */
export function Entra({ entra, children, ...mas }) {
  const [anima] = useState(entra);
  return <div data-entra={anima || undefined} {...mas}>{children}</div>;
}

// La cámara solo gira entre -64° y -22°: de cada caja se ven la tapa, el frente y el lado izquierdo.
// El cristal deja ver también las aristas de atrás (dos caras más), salvo en meses muy llenos.
const cara = (w, h, z, giro) => ({ width: w, height: h, transform: `translate3d(${z.join("px, ")}px)${giro} rotateX(-90deg)` });
function Caja({ w, h, z = 0, cristal, fondo, cajaRef, children }) {
  return (
    <div ref={cajaRef} className={`maqueta-caja${cristal ? " maqueta-cristal" : ""}`} style={{ transform: `translateZ(${z}px)` }}>
      {fondo && <><i className="maqueta-lado" style={cara(w, h, [0, 0, h], "")} /><i className="maqueta-frente" style={cara(w, h, [w, w, h], " rotateZ(-90deg)")} /></>}
      <i className="maqueta-lado" style={cara(w, h, [0, w, h], " rotateZ(-90deg)")} />
      <i className="maqueta-frente" style={cara(w, h, [0, w, h], "")} />
      <i className="maqueta-tapa" style={{ width: w, height: w, transform: `translateZ(${h}px)` }}>{children}</i>
    </div>
  );
}

const SUBE = { duration: 1100, easing: "cubic-bezier(.3, 1.25, .5, 1)" };
/** x, y: esquina. solido y cristal: altos ya calculados. Al cobrar, lo sólido sube y el cristal se encoge. */
export const Torre = memo(function Torre({ pieza, x, y, w, solido, cristal, color, i = 0, baja = false, denso = false, entra }) {
  const [alto, setAlto] = useState({ solido, cristal, de: null });
  if (alto.solido !== solido || alto.cristal !== cristal) setAlto({ solido, cristal, de: { solido: alto.solido, cristal: alto.cristal } });
  const { de } = alto, s = useRef(null), c = useRef(null);
  useLayoutEffect(() => {
    if (!de) return;
    const fin = () => setAlto((a) => ({ ...a, de: null }));
    if (menosMovimiento()) { fin(); return; }
    const hc = cristal || de.cristal, hs = solido || de.solido, van = [];
    if (s.current) van.push(s.current.animate([{ transform: `translateZ(0) scale3d(1, 1, ${de.solido / hs || 0.001})` }, { transform: `translateZ(0) scale3d(1, 1, ${solido / hs || 0.001})` }], SUBE));
    if (c.current) van.push(c.current.animate([{ transform: `translateZ(${de.solido}px) scale3d(1, 1, ${de.cristal / hc || 0.001})` }, { transform: `translateZ(${solido}px) scale3d(1, 1, ${cristal / hc || 0.001})` }], SUBE));
    if (van[0]) van[0].onfinish = fin; else fin();
    return () => van.forEach((a) => a.cancel());
  }, [de, solido, cristal]);
  const hs = solido || de?.solido || 0, hc = cristal || de?.cristal || 0;   // la parte que se acaba sigue hasta terminar de encogerse
  return (
    <Entra entra={entra} className="maqueta-torre" data-pieza={pieza} data-baja={baja || undefined} aria-hidden="true" style={{ left: x, top: y, "--c": color, "--i": i }}>
      {hs > 0 && <Caja cajaRef={s} w={w} h={hs} />}
      {hc > 0 && <Caja cajaRef={c} w={w} h={hc} z={solido} cristal fondo={!denso} />}
    </Entra>
  );
});

/** Sombra de una torre, pintada en el suelo. */
const Sombra = ({ t }) => { const h = (t.solido + t.cristal) * (t.baja ? 0.22 : 1); return <i className="maqueta-sombra" style={{ left: t.x, top: t.y, width: t.w, height: t.w, transform: `translate(${h * 0.16}px, ${h * 0.1}px)` }} />; };

/** Losas que se recorren con las flechas: una sola parada de tabulador para todo el tablero. */
function Suelo({ ancho, fondo, pie = 0, losas, lado, columnas, torres, activa, onEnfoca, quieto, children, etiqueta }) {
  const suelo = useRef(null), sel = Math.max(0, losas.findIndex((l) => l.pieza === activa));
  const flecha = (e) => {
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columnas, ArrowDown: columnas }[e.key], i = losas.findIndex((l) => l.pieza === e.target.dataset?.pieza);
    const j = e.key === "Home" ? 0 : e.key === "End" ? losas.length - 1 : i + paso;
    if (i < 0 || Number.isNaN(j)) return;
    e.preventDefault(); e.stopPropagation();
    if (losas[j]) suelo.current.querySelector(`[data-pieza="${losas[j].pieza}"]`).focus({ preventScroll: true });
  };
  const marco = { left: -ancho / 2, top: -fondo / 2, width: ancho, height: fondo + pie };
  return (
    <>
      <div className="maqueta-base" style={marco} />
      <div ref={suelo} className="maqueta-suelo" data-denso={torres.length > 18 || undefined} style={marco} role="group" aria-label={etiqueta} onKeyDown={flecha}>
        {children}
        {losas.map((l, i) => {
          const pos = { left: ancho / 2 + l.x - lado / 2, top: fondo / 2 + l.y - lado / 2, width: lado, height: lado };
          if (!l.pieza) return <span key={l.id} className="maqueta-losa" data-vacia style={pos} />;
          return (
            <button key={l.pieza} type="button" className={`maqueta-losa ${l.clase || ""}`} data-pieza={l.pieza} data-sel={l.sel || undefined} style={pos} tabIndex={!quieto && i === sel ? 0 : -1}
              aria-label={l.leer} aria-current={l.hoy ? "date" : undefined} onFocus={(e) => onEnfoca(l.pieza, e.target.matches(":focus-visible"))} onBlur={() => onEnfoca(null, false)}><span>{l.texto}</span></button>
          );
        })}
        {torres.map((t) => <Sombra key={t.pieza} t={{ ...t, x: t.x + ancho / 2, y: t.y + fondo / 2 }} />)}
      </div>
    </>
  );
}

const enTorre = (t, denso, entra) => <Torre key={t.pieza} entra={entra} pieza={t.pieza} x={t.x} y={t.y} w={t.w} solido={t.solido} cristal={t.cristal} color={t.color} i={t.i} baja={t.baja} denso={denso} />;

// (memo: señalar una torre cambia su rótulo, no el tablero)
export const TableroMes = memo(function TableroMes({ plano, losas, torres, montones, semana, entra, ...suelo }) {
  const denso = torres.length > 18;
  return (
    <>
      <Suelo {...suelo} ancho={7 * PASO + 44} fondo={plano.filas * PASO + 44} pie={26} losas={losas} lado={LOSA} columnas={7} torres={torres}>
        {semana.map((d, i) => <span key={d} className="maqueta-semana" style={{ left: 22 + i * PASO, top: plano.filas * PASO + 26, width: PASO }} aria-hidden="true">{d}</span>)}
      </Suelo>
      {torres.map((t) => enTorre(t, denso, entra))}
      {montones.map((m) => <Entra key={m.pieza} entra={entra} className="maqueta-torre maqueta-monton" data-pieza={m.pieza} data-baja={m.baja || undefined} aria-hidden="true" style={{ left: m.x, top: m.y, "--i": 0 }}><Caja w={m.w} h={12}>+{m.n}</Caja></Entra>)}
    </>
  );
});

export const TableroGrande = memo(function TableroGrande({ columnas, filas, torres, lamina, entra, ...suelo }) {
  const ancho = columnas * PASO_G + 52, fondo = filas * PASO_G + 52;
  return (
    <>
      <Suelo {...suelo} ancho={ancho} fondo={fondo} lado={LOSA_G} columnas={columnas} torres={torres} />
      {torres.map((t) => enTorre(t, false, entra))}
      {lamina > 0 && <Entra entra={entra} className="maqueta-lamina" style={{ left: 18 - ancho / 2, top: 18 - fondo / 2, width: ancho - 36, height: fondo - 36, transform: `translateZ(${lamina}px)` }} />}
    </>
  );
});
