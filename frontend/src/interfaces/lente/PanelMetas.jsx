// Lado izquierdo de las metas: cómo va el año, mes por mes, y el detalle del mes en foco.
import { Cifra, talla } from "./piezas";

export default function PanelMetas({ estudio, elegir, ir, animar }) {
  const { t, metas, meses, mes, hoy, redondo } = estudio, { year, venta } = metas;
  const m = metas.meses[mes.month], anual = metas.anual || metas.meses.reduce((s, x) => s + x.meta, 0), hayAnual = metas.hay && anual > 0;
  const tope = Math.max(1, ...metas.meses.map((x) => Math.max(x.venta, x.meta))), falta = anual - venta, faltaMes = m.meta - m.venta;
  const verbo = +hoy.slice(0, 4) > year ? (n) => t(`Vendiste ${n}`, `You sold ${n}`) : +hoy.slice(0, 4) < year ? (n) => t(`Ya tienes ${n}`, `You already have ${n}`) : (n) => t(`Llevas ${n}`, `${n} so far`);
  return (
    <>
      <h1 className="lente-titulo" style={{ "--t": talla(verbo(redondo(venta)), 76, 90) }}><Cifra de={`y${year}`} valor={venta} formato={(n) => verbo(redondo(n))} animar={animar} /></h1>
      {hayAnual ? <p className="lente-datos"><span>{t(`La meta de ${year} es ${redondo(anual)}.`, `The ${year} goal is ${redondo(anual)}.`)}</span><span>{falta > 0 ? t(`Te faltan ${redondo(falta)}.`, `${redondo(falta)} to go.`) : t("Ya la cumpliste.", "You already met it.")}</span></p>
        : metas.lista && <p className="lente-datos">{t(`Aún no has puesto metas para ${year}.`, `You have not set goals for ${year} yet.`)}</p>}
      {(venta > 0 || metas.hay) && <div className="lente-anio" role="group" aria-label={t(`Ventas de ${year} por mes`, `${year} sales by month`)}>
        {metas.meses.map((x) => {
          const txt = `${meses[x.mes]}: ${x.meta > 0 ? t(`${redondo(x.venta)} de ${redondo(x.meta)}`, `${redondo(x.venta)} of ${redondo(x.meta)}`) : redondo(x.venta)}`;
          return (
            <button type="button" key={x.mes} aria-pressed={x.mes === mes.month} title={txt} aria-label={txt} onClick={() => elegir(x.mes)}>
              <span className="lente-barra"><i style={{ transform: `scaleY(${x.venta / tope})` }} />{x.meta > 0 && <u style={{ bottom: `${(x.meta / tope) * 100}%` }} />}</span>
              <span>{meses[x.mes].slice(0, 3).toLowerCase()}</span>
            </button>
          );
        })}
      </div>}
      <div className="lente-mes">
        <h2>{meses[mes.month]}</h2>
        <div className="lente-cifras">
          <div><b><Cifra de={`v${year}-${mes.month}`} valor={m.venta} formato={redondo} animar={animar} /></b>{t("vendido", "sold")}</div>
          {m.meta > 0 && <div><b>{redondo(m.meta)}</b><u />{t("de meta", "goal")}</div>}
          {m.meta > 0 && <div><b>{redondo(Math.abs(faltaMes))}</b>{faltaMes > 0 ? t("faltan", "to go") : t("más que la meta", "over the goal")}</div>}
        </div>
      </div>
      <div className="lente-cobro lente-cobro-pie">
        <button type="button" className="lente-btn" data-testid="lente-cambiar-metas" onClick={() => ir("/metas?clasico=1")}>{metas.hay || !metas.lista ? t("Cambiar metas", "Change goals") : t("Poner metas", "Set goals")}</button>
        <button type="button" className="lente-btn lente-btn2" onClick={() => ir("agenda")}>{t(`Ver agenda de ${meses[mes.month].toLowerCase()}`, `See ${meses[mes.month]} schedule`)}</button>
      </div>
    </>
  );
}
