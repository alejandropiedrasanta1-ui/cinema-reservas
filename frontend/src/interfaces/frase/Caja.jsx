// La caja donde se escribe. Lo que se entiende se resalta debajo de las letras mientras escribes, y un pago
// siempre pasa por una línea de confirmación: nada de dinero se guarda solo.
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { leerMonto } from "../useEstudio";
import { cuando, elTipo, frase } from "./decir";
import { useCharla } from "./charla";
import { Boton } from "./piezas";

/** El texto otra vez, transparente al tacto, con sus resaltados: va debajo de la caja, letra sobre letra. */
function Eco({ texto, piezas }) {
  const l = []; let i = 0;
  for (const p of piezas) { if (p.ini > i) l.push(texto.slice(i, p.ini)); l.push(<mark key={p.ini} data-c={p.clase}>{texto.slice(p.ini, p.fin)}</mark>); i = p.fin; }
  return <div className="frase-eco" aria-hidden="true">{l}{texto.slice(i)}{"\u200b"}</div>;
}

function Cobro({ e, inicial, cierra, listo }) {
  const { estudio: { t, es, hoy, dinero, cobrar } } = useCharla();
  const [monto, setMonto] = useState(inicial), [va, setVa] = useState(false), [toco, setToco] = useState(false), ocupado = useRef(false), campo = useRef(null);
  useEffect(() => { campo.current?.focus(); campo.current?.select(); }, []);
  const n = /-\s*\d/.test(monto) ? NaN : leerMonto(monto), vale = n > 0, queda = Math.round((e.falta - n) * 100) / 100;
  const guarda = async () => {
    if (ocupado.current) return;
    if (!vale) { setToco(true); campo.current?.focus(); return; }
    ocupado.current = true; setVa(true);
    const ok = await cobrar(e.id, n);
    ocupado.current = false; setVa(false);
    if (ok) listo(e.id); else campo.current?.focus();
  };
  const [, tipo] = elTipo(e.tipo, es), dice = vale ? (queda < 0 ? t(`Solo faltan ${dinero(e.falta)}.`, `Only ${dinero(e.falta)} left.`) : queda === 0 ? t("Con eso queda pagado.", "That pays it in full.") : t(`Quedan ${dinero(queda)} por cobrar.`, `${dinero(queda)} will be left.`)) : toco || monto.trim() ? t("Escribe una cantidad mayor que cero.", "Enter an amount above zero.") : t(`Le faltan ${dinero(e.falta)}.`, `${dinero(e.falta)} left.`);
  return (
    <motion.form className="frase-bandeja" data-testid="frase-cobro" aria-label={t("Confirmar el pago", "Confirm the payment")} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }} onSubmit={(ev) => { ev.preventDefault(); guarda(); }}>
      <p>{t("Anotar", "Record")} <input ref={campo} data-testid="cobro-monto" className="frase-dato frase-monto" data-c="di" data-lleno type="text" inputMode="decimal" autoComplete="off" size={Math.max(6, Math.min(14, monto.length + 1))} value={monto} placeholder={dinero(e.falta)} onChange={(ev) => { setMonto(ev.target.value); setToco(false); }} aria-label={t("Cuánto te pagaron", "How much you were paid")} aria-invalid={(!vale && !!(toco || monto.trim())) || queda < 0} aria-describedby="frase-queda" /> {t("de", "from")} <b title={e.cliente}>{e.cliente}</b><em>{tipo}, {frase(cuando(e.fecha, hoy, es))}</em></p>
      <div>
        <span id="frase-queda" className="frase-queda" role="status" data-mal={(vale && queda < 0) || (!vale && !!(toco || monto.trim())) || undefined}>{dice}</span>
        {(!vale || queda !== 0) && <button type="button" className="frase-boton" data-suave onClick={() => { setMonto(dinero(e.falta)); campo.current?.focus(); }}>{t("Todo", "All of it")}</button>}
        <button type="submit" className="frase-boton" data-testid="cobro-ok" disabled={va}>{t("Guardar pago", "Save payment")}</button>
        <button type="button" className="frase-abre" onClick={cierra} aria-label={t("No anotar", "Do not record")}><X size={20} /></button>
      </div>
    </motion.form>
  );
}

function Asigna({ e, socio, cierra, listo }) {
  const { estudio: { t, es, asignar }, pila } = useCharla(), caja = useRef(null);
  useEffect(() => { caja.current?.querySelector(".frase-boton")?.focus(); }, []);
  return (
    <motion.div ref={caja} className="frase-bandeja" data-testid="frase-asignar" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}>
      <p>{t("Agregar a", "Add")} <b data-c="pe">{pila.get(socio)}</b> {t("a", "to")} {elTipo(e.tipo, es).join(" ")} {t("de", "of")} <b title={e.cliente}>{e.cliente}</b></p>
      <div><Boton hace={async () => { if (await asignar(e.id, socio)) listo(e.id); }}>{t("Agregar", "Add")}</Boton><button type="button" className="frase-abre" onClick={cierra} aria-label={t("No agregar", "Do not add")}><X size={20} /></button></div>
    </motion.div>
  );
}

/** ref: { enfoca() } */
const Caja = forwardRef(function Caja({ texto, escribe, envia, lee, pista, ejemplos, alEjemplo, bandeja, cierraBandeja, alCobrar, alAsignar, historial }, ref) {
  const { estudio: { t, todos } } = useCharla();
  const area = useRef(null), pos = useRef(-1);
  useImperativeHandle(ref, () => ({ enfoca: () => area.current?.focus({ preventScroll: true }), el: () => area.current }), []);
  const e = bandeja && todos.find((x) => x.id === bandeja.id);
  const tecla = (ev) => {
    if (ev.nativeEvent.isComposing) return;
    if (ev.key === "Enter") { ev.preventDefault(); if (!ev.repeat) { pos.current = -1; envia(); } }
    else if ((ev.key === "ArrowUp" || ev.key === "ArrowDown") && historial.length && (!texto || pos.current >= 0)) {     // flecha arriba: lo último que escribiste
      ev.preventDefault(); pos.current = Math.max(-1, Math.min(historial.length - 1, pos.current + (ev.key === "ArrowUp" ? 1 : -1)));
      escribe(pos.current < 0 ? "" : historial[pos.current]);
    }
  };
  return (
    <div className="frase-pie">
      <div className="frase-caja">
        {e && bandeja.tipo === "cobro" && <Cobro key={`${e.id}${bandeja.monto}${bandeja.vez}`} e={e} inicial={bandeja.monto} cierra={cierraBandeja} listo={alCobrar} />}
        {e && bandeja.tipo === "asigna" && <Asigna key={e.id + bandeja.socio} e={e} socio={bandeja.socio} cierra={cierraBandeja} listo={alAsignar} />}
        <div className="frase-linea">
          <div className="frase-papel">
            <Eco texto={texto} piezas={lee.piezas} />
            <textarea ref={area} className="frase-entrada" data-testid="frase-entrada" rows={1} maxLength={300} value={texto} spellCheck={false} autoComplete="off" placeholder={t("Escribe lo que pasó o lo que necesitas", "Type what happened or what you need")} aria-label={t("Escribe lo que pasó o lo que necesitas", "Type what happened or what you need")} aria-describedby="frase-pista"
              onChange={(ev) => { pos.current = -1; escribe(ev.target.value.normalize("NFC").replace(/\s*\n+\s*/g, ", ")); }} onKeyDown={tecla} />
          </div>
          {texto.trim() && !e && <button type="button" className="frase-boton" data-testid="frase-enviar" onClick={() => envia()}>{t("Enviar", "Send")}</button>}
        </div>
      </div>
      <div className="frase-pista" id="frase-pista">{texto.trim() || e ? pista : ejemplos.map((x) => <button key={x.txt} type="button" title={x.txt} onClick={() => alEjemplo(x)}>{x.txt}</button>)}</div>
    </div>
  );
});
export default Caja;
