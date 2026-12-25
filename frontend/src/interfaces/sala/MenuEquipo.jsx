// Lista que abre el «+» del monitor: agrega a una persona al evento sin arrastrar
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { nDia } from "./util";

export default function MenuEquipo({ estudio, gente, elegido, datos, boton, cerrar, agregar, raiz, ir }) {
  const { t } = estudio, lista = useRef(null), [lugar, setLugar] = useState(null);
  useLayoutEffect(() => {
    const r = raiz.current.getBoundingClientRect(), z = r.width / raiz.current.offsetWidth || 1, b = boton.getBoundingClientRect();
    const sobre = (b.top - r.top) / z, bajo = (r.bottom - b.bottom) / z, x = Math.min((b.left - r.left) / z, r.width / z - 340);
    setLugar(sobre > bajo ? { left: x, bottom: r.height / z - sobre + 8, maxHeight: Math.min(420, sobre - 20) } : { left: x, top: (b.bottom - r.top) / z + 8, maxHeight: Math.min(420, bajo - 20) });
  }, [boton, raiz]);
  useEffect(() => { lista.current?.querySelector("button:not([aria-disabled=true])")?.focus(); }, [lugar]);
  useEffect(() => {
    const fuera = (e) => { if (!lista.current?.contains(e.target) && !boton.contains(e.target)) cerrar(); };
    document.addEventListener("pointerdown", fuera);
    return () => document.removeEventListener("pointerdown", fuera);
  }, [boton, cerrar]);
  const tecla = (e) => {
    const b = [...lista.current.querySelectorAll("button")], i = b.indexOf(document.activeElement);
    const a = { ArrowDown: (i + 1) % b.length, ArrowUp: (i - 1 + b.length) % b.length, Home: 0, End: b.length - 1 }[e.key];
    if (a !== undefined) { e.preventDefault(); b[a]?.focus(); }
    if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); cerrar(); boton.focus(); }
    e.stopPropagation();
  };
  const mismoDia = datos.porDia.get(nDia(elegido.fecha)) || [];
  return (
    <div className="sala-menu" role="menu" aria-label={t("Agregar a alguien al evento", "Add someone to the event")} ref={lista} style={lugar || { visibility: "hidden" }} onKeyDown={tecla}>
      {gente.map((s) => {
        const va = elegido.equipo.some((p) => p.id === s.id), otro = mismoDia.find((e) => e.id !== elegido.id && e.equipo.some((p) => p.id === s.id));
        return (
          <button key={s.id} type="button" role="menuitem" data-testid="agregar-persona" aria-disabled={va || undefined} title={s.nombre} onClick={() => { if (va) return; cerrar(); boton.focus(); agregar(elegido.id, s.id); }}>
            <span>{s.nombre}</span><small>{va ? t("Ya va", "Already going") : otro ? t(`Ese día va con ${otro.cliente}`, `Busy with ${otro.cliente}`) : s.rol}</small>
          </button>
        );
      })}
      {!gente.length && <button type="button" role="menuitem" onClick={() => ir("/socios?clasico=1")}><span>{t("Agregar personas a tu equipo", "Add people to your team")}</span></button>}
    </div>
  );
}
