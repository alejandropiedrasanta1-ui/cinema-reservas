// La columna derecha: el mes con lo pagado y lo que falta en cada día, los totales y la meta.
import { memo, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { diasDelMes, iso } from "../useEstudio";
import { diaSem } from "./entender";
import { nombreDia } from "./decir";

const Dias = memo(function Dias({ mes, eventos, hoy, elegido, es, dinero, alDia, cambiarMes, etiqueta }) {
  const n = diasDelMes(mes.year, mes.month), hueco = diaSem(iso(mes.year, mes.month, 1)), caja = useRef(null);
  const porDia = useMemo(() => {
    const m = new Map();
    for (const e of eventos) { const x = m.get(e.dia) || { n: 0, total: 0, falta: 0, quien: e.cliente }; x.n += 1; x.total += e.total; x.falta += e.falta; m.set(e.dia, x); }
    return m;
  }, [eventos]);
  const deHoy = +hoy.slice(8, 10), esEste = hoy.startsWith(iso(mes.year, mes.month, 1).slice(0, 7));
  const [foco, setFoco] = useState(null);                                  // con Tab se entra a un solo día; las flechas mueven
  const enElegido = elegido?.startsWith(iso(mes.year, mes.month, 1).slice(0, 7)) ? +elegido.slice(8, 10) : null;
  const tab = Math.min(n, foco || enElegido || (esEste ? deHoy : [...porDia.keys()][0] || 1));
  const enfoca = (d) => { setFoco(d); setTimeout(() => caja.current?.querySelector(`[data-dia="${d}"]`)?.focus(), 0); };
  const tecla = (ev) => {
    const d = +ev.target.dataset.dia; if (!d) return;
    const paso = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[ev.key];
    if (paso) {
      ev.preventDefault(); const x = d + paso;
      if (x >= 1 && x <= n) enfoca(x);
      else { const k = x < 1 ? -1 : 1, f = new Date(mes.year, mes.month + k, 1), otros = diasDelMes(f.getFullYear(), f.getMonth()); cambiarMes(k); enfoca(k < 0 ? otros + x : x - n); }
    } else if (ev.key === "Home" || ev.key === "End") { ev.preventDefault(); enfoca(ev.key === "Home" ? 1 : n); }
    else if (ev.key === "PageUp" || ev.key === "PageDown") { ev.preventDefault(); const k = ev.key === "PageUp" ? -1 : 1, f = new Date(mes.year, mes.month + k, 1); cambiarMes(k); enfoca(Math.min(d, diasDelMes(f.getFullYear(), f.getMonth()))); }
  };
  return (
    <div className="frase-dias" ref={caja} role="group" aria-label={etiqueta} onKeyDown={tecla}>
      {(es ? "LMMJVSD" : "MTWTFSS").split("").map((d, i) => <span key={i} aria-hidden="true">{d}</span>)}
      {Array.from({ length: n }, (_, i) => {
        const d = i + 1, x = porDia.get(d), f = iso(mes.year, mes.month, d), pagado = x ? (x.total > 0 ? Math.max(0, Math.min(1, 1 - x.falta / x.total)) : null) : 0;
        const dice = `${nombreDia(f, es)} ${d}${x ? `: ${x.n === 1 ? x.quien : `${x.n} ${es ? "eventos" : "events"}`}, ${x.falta > 0 ? (es ? `faltan ${dinero(x.falta)}` : `${dinero(x.falta)} left`) : x.total > 0 ? (es ? "pagado" : "paid") : es ? "sin precio" : "no price"}` : ""}`;
        return <button key={d} type="button" data-dia={d} data-ev={x ? (pagado === null ? "sin" : "si") : undefined} tabIndex={d === tab ? 0 : -1} aria-current={esEste && d === deHoy ? "date" : undefined} aria-pressed={enElegido === d} aria-label={dice} title={x ? dice : undefined}
          style={{ gridColumnStart: i === 0 ? hueco + 1 : undefined, "--f": x && pagado !== null ? `${pagado * 100}%` : undefined }} onFocus={() => setFoco(d)} onClick={() => alDia(f)}>{d}{x?.n > 1 && <small aria-hidden="true">{x.n}</small>}</button>;
      })}
    </div>
  );
});

export default function Calendario({ estudio, elegido, alDia, alMes, alHoy, deben, ir, fuera }) {
  const { t, es, mes, hoy, eventos, resumen, metas, nombreMes, cargando, dinero, esMesActual } = estudio;
  const meta = metas.year === mes.year ? metas.meses[mes.month] : null, m = nombreMes.toLowerCase(), titulo = `${nombreMes}${mes.year === +hoy.slice(0, 4) ? "" : ` ${mes.year}`}`;
  return (
    <div className="frase-mes" inert={fuera || undefined}>
      <div className="frase-mes-cabeza">
        <h2 aria-live="polite">{titulo}</h2>
        {!esMesActual && <button type="button" className="frase-hoy" onClick={alHoy}>{t("Hoy", "Today")}</button>}
        <button type="button" onClick={() => alMes(-1)} aria-label={t("Mes anterior", "Previous month")} data-testid="frase-mes-antes"><ChevronLeft size={22} /></button>
        <button type="button" onClick={() => alMes(1)} aria-label={t("Mes siguiente", "Next month")} data-testid="frase-mes-despues"><ChevronRight size={22} /></button>
      </div>
      <Dias mes={mes} eventos={eventos} hoy={hoy} elegido={elegido} es={es} dinero={dinero} alDia={alDia} cambiarMes={alMes} etiqueta={titulo} />
      <dl className="frase-totales">
        <div><dt>{t("Cobrado", "Collected")}</dt><dd>{cargando ? "" : dinero(resumen.cobrado)}</dd></div>
        <div><dt>{t("Por cobrar", "To collect")}</dt><dd>{cargando ? "" : resumen.falta > 0 ? <button type="button" onClick={() => deben(mes)} title={t("Ver quién te debe", "See who owes you")}>{dinero(resumen.falta)}</button> : dinero(0)}</dd></div>
        <div><dt>{t(`Meta de ${m}`, `${nombreMes} goal`)}</dt><dd>{cargando || !metas.lista ? "" : <button type="button" onClick={() => ir("metas")}>{meta?.meta > 0 ? `${Math.round((meta.venta / meta.meta) * 100)} %` : t("Sin meta", "Not set")}</button>}</dd></div>
      </dl>
    </div>
  );
}
