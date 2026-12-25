// Metas: los 12 meses como clips en una pista. La altura es lo vendido y la línea clara, la meta
import { useRef } from "react";
import { iso } from "../useEstudio";
import { tope } from "./util";

/** Escala «redonda» que cubre el máximo con 3 o 4 rayas. */
function escala(max) {
  const p = 10 ** Math.floor(Math.log10(max / 3)), paso = [1, 2, 2.5, 5, 10].map((x) => x * p).find((x) => max / x <= 4), n = Math.ceil((max * 1.04) / paso);
  return { techo: paso * n, rayas: Array.from({ length: n }, (_, i) => paso * (i + 1)) };
}
const corto = (v, t) => (v >= 1e6 ? `${+(v / 1e6).toFixed(1)} M` : v >= 1e4 ? `${Math.round(v / 1e3)} ${t("mil", "k")}` : v >= 1e3 ? `${+(v / 1e3).toFixed(1)} ${t("mil", "k")}` : `${Math.round(v)}`);

export default function Metas({ estudio, vista, med, irMes, ir }) {
  const { t, metas, mes, redondo } = estudio, zona = useRef(null), activa = vista === "metas";
  const { techo, rayas } = escala(Math.max(1000, ...metas.meses.map((m) => Math.max(m.venta, m.meta)))), hay = metas.venta > 0 || metas.hay, alto = (v) => `${(v / techo) * 100}%`;
  const elegir = (e) => { const r = zona.current.getBoundingClientRect(), m = tope(0, Math.floor(((e.clientX - r.left) / r.width) * 12), 11); if (m !== mes.month) irMes(mes.year, m); };
  const toma = (e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); zona.current.querySelector("[role=slider]").focus({ preventScroll: true }); elegir(e); };
  const tecla = (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (d) { e.preventDefault(); irMes(mes.year, mes.month + d); }
    if (e.key === "Home" || e.key === "End") { e.preventDefault(); irMes(mes.year, e.key === "Home" ? 0 : 11); }
    if (e.key === "Enter") { e.preventDefault(); ir("agenda"); }
  };
  const altoZona = med.linea - med.barra - med.regla;
  // si la línea de la meta cruza el número del clip, el número baja
  const baja = (x) => { const d = ((x.venta - x.meta) / techo) * altoZona; return x.meta > 0 && d > -1 && d < med.u * 1.9 ? d + med.u * 0.25 : undefined; };
  const m = metas.meses[mes.month], ancho = med.ancho / 12, iguales = metas.meses.every((x) => x.meta === metas.meses[0].meta);
  const cifra = (v) => { const s = redondo(v); return s.length * med.u * 0.56 > ancho - 10 ? corto(v, t) : s; };
  const nombre = (i) => (ancho < med.u * 6 ? estudio.meses[i].slice(0, 3) : estudio.meses[i]);
  const dice = `${estudio.meses[mes.month]} ${mes.year}, ${redondo(m.venta)}${m.meta > 0 ? t(` de ${redondo(m.meta)}`, ` of ${redondo(m.meta)}`) : ""}`;
  return (
    <div className="sala-metas" data-activa={activa || undefined} inert={!activa}>
      <div className="sala-ejes">
        <div className="sala-ejes-pie"><b>{t("Ventas", "Sales")}</b><small>{redondo(metas.venta)}</small></div>
        <div className="sala-ejes-zona">
          {hay && rayas.map((v) => Math.abs(v - (iguales ? m.meta : -techo)) / techo > 0.07 && v < techo && <span key={v} style={{ bottom: alto(v) }}>{corto(v, t)}</span>)}
          {iguales && m.meta > 0 && <span className="sala-eje-meta" style={{ bottom: `max(${alto(m.meta)}, .75em)` }}>{t("Meta", "Goal")} {corto(m.meta, t)}</span>}
        </div>
      </div>
      <div className="sala-meses" data-testid="meses" onMouseDown={(e) => e.preventDefault()} onPointerDown={toma} onPointerMove={(e) => { if (e.buttons & 1) elegir(e); }} onDoubleClick={() => ir("agenda")}>
        <div className="sala-meses-regla">{metas.meses.map((x) => <span key={x.mes} data-hoy={estudio.hoy.startsWith(iso(mes.year, x.mes, 1).slice(0, 7)) || undefined}>{nombre(x.mes)}</span>)}</div>
        <div className="sala-meses-zona" ref={zona}>
          {hay && rayas.map((v) => v < techo && <i key={v} className="sala-raya" style={{ bottom: alto(v) }} />)}
          <div className="sala-cabezal" style={{ transform: `translate3d(${(mes.month + 0.5) * ancho}px,0,0)` }}>
            <button type="button" role="slider" data-testid="cabezal-metas" aria-label={t("Mes que se muestra", "Month shown")} aria-valuemin={1} aria-valuemax={12} aria-valuenow={mes.month + 1} aria-valuetext={dice} onKeyDown={tecla}>{nombre(mes.month)}</button>
          </div>
          {metas.meses.map((x, i) => {
            const bajo = x.venta / techo < 0.16;
            return (
              <div key={x.mes} className="sala-mes" data-sel={x.mes === mes.month || undefined} style={{ "--i": i }}>
                <div className="sala-barra-mes" style={{ height: alto(x.venta), "--c": x.meta > 0 ? (x.llego ? "var(--verde)" : "var(--naranja)") : "var(--gris)" }}>{!bajo && <span style={{ top: baja(x) }}>{cifra(x.venta)}</span>}</div>
                {bajo && x.venta > 0 && <span className="sala-mes-fuera" style={{ bottom: alto(x.venta) }}>{cifra(x.venta)}</span>}
                {x.meta > 0 && <i className="sala-meta" style={{ bottom: alto(x.meta) }} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
