// La frase: la app te cuenta cómo va todo con palabras y tú le escribes lo que pasó.
import "./frase.css";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { api, deleteReservation } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { getEventTypeList, getEventTypeName } from "@/lib/eventConfig";
import { toast } from "@/hooks/use-toast";
import { Marca, MenuMas } from "../Marco";
import { useRecordado } from "../useEstudio";
import { entender, indice } from "./entender";
import { ejemplos, nombresDePila } from "./decir";
import { Charla } from "./charla";
import { Boton } from "./piezas";
import { Ayuda, Cliente, Deben, Dia, Elige, Equipo, Guardada, Inicio, Mes, Metas, PaginaEvento, Rango, Socio } from "./Paginas";
import Calendario from "./Calendario";
import Caja from "./Caja";
import Reserva from "./Reserva";

const mesDeFecha = (f) => ({ year: +f.slice(0, 4), month: +f.slice(5, 7) - 1 });
const cent = (n) => Math.round(n * 100) / 100;

export default function Frase({ estudio, vista, ir, abrir, nueva }) {
  const { t, es, hoy, todos, equipo, mes, cambiarMes, irHoy, esMesActual, cargando, error, recargar, proximo, dinero } = estudio;
  // página que contesta a algo (sin página: la de la vista). Guarda su vista: al cambiar de vista ya no aplica
  const [pagina, setPagina] = useRecordado("frase.pagina", null);
  const [texto, setTexto] = useRecordado("frase.texto", "");
  const [ficha, setFicha] = useRecordado("frase.ficha", null);              // reserva nueva abierta: { lee: lo último que se entendió, manual: {campo: texto} }
  const [bandeja, setBandeja] = useRecordado("frase.bandeja", null);        // confirmación sobre la caja: un pago o alguien que va
  const [historial, setHistorial] = useRecordado("frase.historial", []);
  const [escribiendo, setEscribiendo] = useState(false);
  const caja = useRef(null), raiz = useRef(null), hoja = useRef(null);
  const pag = pagina?.vista === vista ? pagina : null;

  const tipos = useMemo(() => { void todos; return getEventTypeList().map((key) => ({ key, nombre: getEventTypeName(key) })); }, [todos]);
  const ctx = useMemo(() => ({ hoy, es, tipos, eventos: todos, porId: new Map(todos.map((e) => [e.id, e])), clientes: indice(todos.map((e) => ({ id: e.id, nombre: e.cliente }))), equipo: indice(equipo.map((s) => ({ id: s.id, nombre: s.nombre }))) }), [hoy, es, tipos, todos, equipo]);
  const pila = useMemo(() => nombresDePila(equipo), [equipo]);
  const lee = useMemo(() => entender(texto, { ...ctx, vivo: escribiendo }), [texto, ctx, escribiendo]);
  useEffect(() => { if (!escribiendo) return; const id = setTimeout(() => setEscribiendo(false), 700); return () => clearTimeout(id); }, [escribiendo, texto]);
  useEffect(() => { caja.current?.enfoca(); }, []);

  const escribe = useCallback((v) => {
    setTexto(v); setEscribiendo(true); setBandeja((b) => (b?.deTexto ? null : b));
    const r = entender(v, { ...ctx, vivo: true }), c = r.campos;
    if (r.intencion === "reserva" && (c.cliente || c.fecha || c.total != null)) setFicha((f) => ({ manual: f?.manual || {}, lee: r }));
    else if (r.intencion !== "reserva" && !r.posible) setFicha((f) => (f && Object.keys(f.manual).length ? f : null));
  }, [ctx, setTexto, setBandeja, setFicha]);

  const va = useCallback((p) => { setPagina(p); if (p && p.vista !== vista) ir(p.vista); hoja.current?.scrollTo({ top: 0 }); }, [vista, ir, setPagina]);
  const limpia = useCallback(() => { setTexto(""); setFicha(null); }, [setTexto, setFicha]);
  // acciones que se piden desde las frases
  const hace = useMemo(() => {
    const cobrar = (id, pago = {}, deTexto = false) => {
      const e = todos.find((x) => x.id === id); if (!e) return;
      if (!(e.falta > 0)) { va({ vista: "agenda", tipo: "evento", id, nota: e.total > 0 ? t("No anoté nada: ya está pagado.", "Nothing recorded: it is already paid.") : t("No anoté nada: primero ponle precio.", "Nothing recorded: set a price first.") }); return; }
      const m = pago.todo ? e.falta : pago.pct ? Math.min(e.falta, cent((e.total * pago.pct) / 100)) : pago.monto;
      setBandeja({ tipo: "cobro", id, monto: m > 0 ? dinero(m) : "", deTexto, vez: Date.now() });
    };
    return {
      abrir, ir: (v) => { setPagina(null); ir(v); },
      nueva: (f) => nueva(f),
      evento: (id) => va({ vista: "agenda", tipo: "evento", id }),
      socio: (id) => va({ vista: "equipo", tipo: "socio", id }),
      dia: (fecha) => { cambiarMes(mesDeFecha(fecha)); va({ vista: "agenda", tipo: "dia", fecha }); },
      deben: (m) => va({ vista: "agenda", tipo: "deben", mes: m?.year ? m : null }),
      mes: (m) => cambiarMes(m),
      inicio: () => { irHoy(); setPagina(null); setBandeja(null); if (vista !== "agenda") ir("agenda"); caja.current?.enfoca(); },
      cobrar, asignar: estudio.asignar,
      confirmaAsignar: (id, socio) => setBandeja({ tipo: "asigna", id, socio, deTexto: true }),
      ejemplo: (x) => { if (x.hace) enviaRef.current(x.txt); else { escribe(x.txt); caja.current?.enfoca(); } },
      // deshacer una reserva recién hecha: solo si nadie le ha puesto nada después
      quitar: async (id) => {
        try {
          const r = (await api.get(`/reservations/${id}`, { noCache: true })).data;
          if ((r.assigned_partners || []).length || cent(r.advance_paid) !== pagina?.anticipo) { toast({ title: t("Esa reserva ya tiene cambios", "That booking already has changes"), description: t("Ábrela para borrarla.", "Open it to delete it."), variant: "destructive" }); await recargar(); return; }
          await deleteReservation(id); irHoy(); await recargar(); va({ vista: "agenda", tipo: "inicio", nota: t(`Quité la reserva de ${r.client_name}.`, `I removed the booking for ${r.client_name}.`) });
        } catch (e) { toast({ title: t("No se pudo quitar", "Could not remove it"), description: apiMsg(e), variant: "destructive" }); recargar(); }
      },
    };
  }, [abrir, ir, nueva, va, t, todos, dinero, estudio.asignar, cambiarMes, irHoy, recargar, vista, pagina, escribe, setPagina, setBandeja]);

  const envia = (dicho = texto) => {
    if (cargando) return;
    const r = entender(dicho, ctx), agenda = (p) => va({ vista: "agenda", ...p });
    if (r.intencion === "vacio") return;
    setEscribiendo(false); setHistorial((h) => [dicho.trim(), ...h.filter((x) => x !== dicho.trim())].slice(0, 20));
    if (r.intencion === "reserva") {                                          // Enter lleva a lo que falta; si no falta nada, a guardar
      setTexto(dicho); setFicha((f) => ({ manual: f?.manual || {}, lee: r }));
      setTimeout(() => { const f = raiz.current?.querySelector(".frase-ficha"), falta = ["cliente", "fecha", "total"].map((k) => f?.querySelector(`[name="${k}"]`)).find((x) => x && !x.value.trim()); (falta || f?.querySelector('[data-testid="frase-guardar"]'))?.focus(); }, 60);
      return;
    }
    if (!ficha || !Object.keys(ficha.manual).length) setFicha(null);
    if (r.intencion === "pago") {
      const pago = { monto: r.monto, todo: r.todo, pct: r.pct };
      if (r.ids.length === 1) { const [id] = r.ids; if (r.otro || !(vista === "agenda" && !pag && esMesActual && proximo?.id === id)) agenda({ tipo: "evento", id, nota: r.otro && t(`Voy uno por uno: después escribe el pago de ${r.otro}.`, `One at a time: write the payment from ${r.otro} next.`) }); hace.cobrar(id, pago, true); setTexto(dicho); }
      else { const deudas = todos.filter((e) => e.falta > 0), cerca = [...deudas.filter((e) => e.fecha >= hoy).slice(0, 6), ...deudas.filter((e) => e.fecha < hoy).slice(-3)].sort((a, b) => a.fecha.localeCompare(b.fecha)); agenda({ tipo: "elige", para: "pago", pago, ...(r.ids.length ? { ids: r.ids } : { ids: cerca.map((e) => e.id), nombre: r.nombre }) }); setTexto(dicho); }
      return;
    }
    if (r.intencion === "nada") { setTexto(dicho); agenda({ tipo: "ayuda", nada: true }); return; }
    setBandeja(null);
    if (r.intencion === "ayuda") agenda({ tipo: "ayuda" });
    else if (r.intencion === "metas") { if (r.mes) cambiarMes(r.mes); hace.ir("metas"); }
    else if (r.intencion === "debo") { if (r.socios.length === 1) hace.socio(r.socios[0]); else hace.ir("equipo"); }
    else if (r.intencion === "deben") { if (r.mes) cambiarMes(r.mes); hace.deben(r.mes); }
    else if (r.intencion === "asignar") {
      if (r.ids.length === 1 && r.socios.length === 1) { agenda({ tipo: "evento", id: r.ids[0] }); hace.confirmaAsignar(r.ids[0], r.socios[0]); }
      else if (r.ids.length === 1) agenda({ tipo: "evento", id: r.ids[0], agregar: true });
      else agenda({ tipo: "elige", para: "asignar", ids: r.ids, socios: r.socios });
    } else if (r.intencion === "cliente") {
      const nombres = new Set(r.ids.map((i) => ctx.porId.get(i)?.cliente));
      if (r.ids.length === 1 && !r.socios.length) hace.evento(r.ids[0]);
      else if (!r.ids.length && r.socios.length === 1) hace.socio(r.socios[0]);
      else if (nombres.size === 1 && !r.socios.length) agenda({ tipo: "cliente", ids: r.ids });
      else agenda({ tipo: "elige", para: "ver", ids: r.ids, socios: r.socios });
    } else if (r.sigue) hace.inicio();
    else if (r.fecha) hace.dia(r.fecha);
    else if (r.rango) { cambiarMes(mesDeFecha(r.rango[0])); agenda({ tipo: "rango", rango: r.rango, nombre: r.nombre }); }
    else if (r.mala) agenda({ tipo: "ayuda", nada: true });
    else { if (r.mes) cambiarMes(r.mes); agenda({ tipo: "mes" }); }
    setTexto("");
  };
  const enviaRef = useRef(envia); useEffect(() => { enviaRef.current = envia; });

  const cierraBandeja = useCallback(() => { setBandeja(null); caja.current?.enfoca(); }, [setBandeja]);
  const cierraFicha = useCallback(() => { setFicha(null); caja.current?.enfoca(); }, [setFicha]);
  const hecho = (id) => {                                                      // se guardó: la frase ya no hace falta
    if (bandeja?.deTexto) limpia();
    setBandeja(null); if (pag?.tipo === "elige") va({ vista: "agenda", tipo: "evento", id });
    caja.current?.enfoca();
  };
  const guardada = (doc) => { limpia(); cambiarMes(mesDeFecha(doc.event_date)); va({ vista: "agenda", tipo: "guardada", id: doc.id, anticipo: cent(doc.advance_paid) }); caja.current?.enfoca(); };

  const tecla = (ev) => {
    // con el menú o el formulario de siempre abiertos, las teclas son de ellos
    if (ev.defaultPrevented || raiz.current?.querySelector(".if-mas-caja") || document.querySelector(".cp-rf")) return;
    if (ev.key === "Escape") {
      if (bandeja) cierraBandeja(); else if (ficha) cierraFicha(); else if (texto && ev.target === caja.current?.el()) setTexto(""); else if (pag || !esMesActual) hace.inicio();
    } else if (ev.key.length === 1 && ev.key !== " " && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !/^(?:INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) caja.current?.enfoca();   // se escribe sin ir a buscar la caja
  };
  const alMes = useCallback((d) => { if (vista === "agenda") setPagina(null); cambiarMes(d); }, [vista, setPagina, cambiarMes]);
  const alHoy = useCallback(() => { if (vista === "agenda") setPagina(null); irHoy(); }, [vista, setPagina, irHoy]);

  // lo que se va a hacer con Enter, dicho antes de hacerlo
  const pista = (() => {
    if (bandeja) return bandeja.tipo === "cobro" ? t("Enter guarda el pago. Escape lo deja sin anotar.", "Enter saves the payment. Escape leaves it out.") : t("Enter lo agrega al evento.", "Enter adds them to the event.");
    if (lee.intencion === "pago") {
      const e = lee.ids.length === 1 && ctx.porId.get(lee.ids[0]);
      if (e) return !(e.falta > 0) ? t(`${e.cliente} ya no te debe nada.`, `${e.cliente} does not owe you anything.`) : lee.monto || lee.todo || lee.pct ? t(`Un pago de ${dinero(lee.todo ? e.falta : lee.pct ? Math.min(e.falta, cent((e.total * lee.pct) / 100)) : lee.monto)} de ${e.cliente}. Enter para revisarlo.`, `A payment of ${dinero(lee.todo ? e.falta : lee.pct ? Math.min(e.falta, cent((e.total * lee.pct) / 100)) : lee.monto)} from ${e.cliente}. Press Enter to review it.`) : t(`¿Cuánto te pagó ${e.cliente}?`, `How much did ${e.cliente} pay?`);
      return lee.ids.length ? t("Hay varios que coinciden. Enter para elegir cuál.", "Several match. Press Enter to choose which.") : lee.nombre ? t(`No tengo a nadie que se llame ${lee.nombre}.`, `I have no one called ${lee.nombre}.`) : t("Enter para elegir quién te pagó.", "Press Enter to choose who paid you.");
    }
    if (lee.intencion === "reserva") return t("Revisa la reserva a la derecha. Enter te lleva a guardarla.", "Check the booking on the right. Press Enter to go and save it.");
    if (lee.intencion === "nada") return escribiendo ? "" : t("Eso todavía no lo entiendo.", "I do not get that yet.");
    return t("Enter para ver la respuesta.", "Press Enter to see the answer.");
  })();
  const sugeridos = useMemo(() => { const l = ejemplos({ todos, proximo, hoy, es, debeEquipo: estudio.debeEquipo, tipos }); return (todos.length ? l.filter((x) => x.que !== "reserva") : l.filter((x) => x.que !== "agenda")).slice(0, 3); }, [todos, proximo, hoy, es, estudio.debeEquipo, tipos]);

  const e = pag?.id && todos.find((x) => x.id === pag.id);
  // aparte de lo que se teclea: escribir no vuelve a dibujar una lista de cuarenta filas
  const contenido = useMemo(() => (cargando ? (error ? <SinDatos t={t} error={error} recargar={recargar} /> : <div className="frase-parte frase-espera" role="status"><p>{t("Leyendo tu agenda…", "Reading your schedule…")}</p></div>)
    : pag?.tipo === "evento" ? (e ? <PaginaEvento e={e} nota={pag.nota} agregar={pag.agregar} /> : <Inicio />)
      : pag?.tipo === "dia" ? <Dia fecha={pag.fecha} /> : pag?.tipo === "rango" ? <Rango {...pag} /> : pag?.tipo === "mes" ? <Mes />
        : pag?.tipo === "deben" ? <Deben mes={pag.mes} /> : pag?.tipo === "cliente" ? <Cliente ids={pag.ids} /> : pag?.tipo === "elige" ? <Elige {...pag} />
          : pag?.tipo === "guardada" ? <Guardada id={pag.id} /> : pag?.tipo === "ayuda" ? <Ayuda nada={pag.nada} /> : pag?.tipo === "socio" ? <Socio id={pag.id} />
            : pag?.tipo === "inicio" ? <Inicio nota={pag.nota} /> : vista === "equipo" ? <Equipo /> : vista === "metas" ? <Metas /> : esMesActual ? <Inicio /> : <Mes />), [cargando, error, recargar, t, pag, e, vista, esMesActual]);
  const clave = cargando ? "espera" : pag ? `${pag.tipo}${pag.id || pag.fecha || ""}${pag.ids || ""}${pag.rango || ""}${pag.tipo === "mes" ? mes.year * 12 + mes.month : ""}${pag.mes ? pag.mes.year * 12 + pag.mes.month : ""}` : vista === "agenda" && !esMesActual ? `mes${mes.year * 12 + mes.month}` : vista === "metas" ? `metas${mes.year}` : vista;
  // se lee en voz alta la primera frase de cada página nueva, no cada número que cambia
  const [voz, setVoz] = useState("");
  useEffect(() => { const id = setTimeout(() => setVoz([...(hoja.current?.querySelectorAll(".frase-parte > p") || [])].map((p) => p.textContent).join(" ").slice(0, 300)), 700); return () => clearTimeout(id); }, [clave]);

  const charla = useMemo(() => ({ estudio, pila, hace, tipos }), [estudio, pila, hace, tipos]);
  const enlace = (v, id, nombre) => <button type="button" data-testid={id} aria-current={vista === v ? "page" : undefined} onClick={() => { setPagina(null); setBandeja(null); if (v === "agenda" && vista === "agenda") irHoy(); if (v !== vista) ir(v); }}>{nombre}</button>;
  return (
    <Charla.Provider value={charla}>
      <div className="frase" data-testid="if-frase" ref={raiz} onKeyDown={tecla}>
        <div className="frase-marco">
          <div className="frase-izq">
            <header className="frase-cabeza">
              <Marca />
              <nav aria-label={t("Secciones", "Sections")}>{enlace("agenda", "nav-dashboard", t("Agenda", "Schedule"))}{enlace("equipo", "nav-socios", t("Equipo", "Team"))}{enlace("metas", "nav-metas", t("Metas", "Goals"))}</nav>
              <button type="button" className="frase-nueva" data-testid="new-event-btn" onClick={() => nueva()}>{t("Nueva reserva", "New booking")}</button>
              <MenuMas className="frase-mas" />
            </header>
            <div className="frase-hoja" ref={hoja}>
              {error && !cargando && <p className="frase-atrasado" role="alert">{t("Sin conexión: esto puede estar atrasado.", "Offline: this may be out of date.")} <Boton suave hace={recargar}>{t("Reintentar", "Try again")}</Boton></p>}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div key={clave} className="frase-cuerpo" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }} exit={{ opacity: 0, y: -22, transition: { duration: 0.16, ease: "easeIn" } }}>{contenido}</motion.div>
              </AnimatePresence>
            </div>
            <Caja ref={caja} texto={texto} escribe={escribe} envia={envia} lee={lee} pista={pista} ejemplos={cargando ? [] : sugeridos} alEjemplo={hace.ejemplo} bandeja={bandeja} cierraBandeja={cierraBandeja} alCobrar={hecho} alAsignar={hecho} historial={historial} />
          </div>
          <aside className="frase-der" aria-label={t("El mes", "The month")}>
            <Calendario estudio={estudio} elegido={pag?.tipo === "dia" ? pag.fecha : pag?.tipo === "evento" ? e?.fecha : null} alDia={hace.dia} alMes={alMes} alHoy={alHoy} deben={hace.deben} ir={hace.ir} fuera={!!ficha} />
            <AnimatePresence>{ficha && <Reserva key="ficha" lee={lee.intencion === "reserva" ? lee : ficha.lee} manual={ficha.manual} pon={(k, v) => setFicha((f) => ({ ...f, manual: { ...f?.manual, [k]: v } }))} cierra={cierraFicha} alGuardar={guardada} />}</AnimatePresence>
          </aside>
        </div>
        <div className="frase-oculto" role="status">{voz}</div>
      </div>
    </Charla.Provider>
  );
}

const SinDatos = ({ t, error, recargar }) => (
  <div className="frase-parte" role="alert">
    <p>{t("No pude leer tu agenda.", "I could not read your schedule.")}</p>
    <div className="frase-chico">{error}</div>
    <div className="frase-acciones"><Boton hace={recargar} data-testid="frase-reintentar">{t("Intentar otra vez", "Try again")}</Boton></div>
  </div>
);
