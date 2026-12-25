// Piezas que funcionan y no tienen aspecto (clases b-…): cada interfaz las coloca y las viste en su CSS.
// Traen la lógica, el teclado, los nombres para lectores de pantalla y los data-testid que usan las pruebas.
import { useEffect, useRef, useState } from "react";
import { Check, FileText, Map as MapIcon, Plus, X } from "lucide-react";
import Grafico from "@/components/motion/Grafico";
import Numero from "@/components/motion/Numero";
import SocioForm from "@/components/SocioForm";
import { useNavItems } from "@/components/sidebar/navItems";
import { api, deleteSocio } from "@/lib/api";
import { apiMsg } from "@/lib/apiMsg";
import { confirmar } from "@/lib/confirmar";
import { copyText, fillMessage, getOfferSettings, messageData, openWhatsApp } from "@/lib/offer";
import { useSettings } from "@/context/SettingsContext";
import { toast } from "@/hooks/use-toast";
import { CAMPOS, enlaceMapa, LUGARES } from "./useFicha";

const cl = (...c) => c.filter(Boolean).join(" ");

// ── navegación ──
const VISTAS = [["agenda", "/dashboard", "Agenda", "Agenda"], ["lista", "/calendario", "Reservas", "Bookings"], ["equipo", "/socios", "Equipo", "Team"], ["metas", "/metas", "Metas", "Goals"], ["datos", "/base-de-datos", "Datos", "Data"], ["apariencia", "/apariencia", "Apariencia", "Appearance"], ["ajustes", "/ajustes", "Ajustes", "Settings"], ["actualizaciones", "/actualizaciones", "Actualizar", "Update"]];
/** [{ id, nombre, Icono, principal }] de todas las pantallas (respeta las que se ocultaron en el menú). */
export function useMenu(estudio) {
  const items = useNavItems();
  return VISTAS.map(([id, ruta, es, en], i) => ({ id, nombre: estudio.t(es, en), Icono: items.find((x) => x.path === ruta)?.icon, principal: i < 4, hay: i < 4 || items.some((x) => x.path === ruta) })).filter((x) => x.hay);
}
/** Botón de una pantalla del menú, con aria-current. children lo dibuja; sin él, pone el nombre. */
export function IrA({ m, vista, ir, className, children, ...p }) {
  const aqui = vista === m.id || (vista === "ficha" && m.id === "lista");
  return <button type="button" className={className} aria-current={aqui ? "page" : undefined} data-testid={`if-ir-${m.id}`} onClick={() => ir(m.id)} {...p}>{children ?? m.nombre}</button>;
}
export function Nueva({ nueva, estudio, className, children, ...p }) { return <button type="button" className={className} data-testid="if-nueva" onClick={() => nueva()} {...p}>{children ?? estudio.t("Nueva reserva", "New booking")}</button>; }

// ── cobrar ──
/** Monto + Todo + Cobrar. al(ok) avisa cuando se guardó (para la animación). No sale si ya no deben nada. */
export function Cobro({ estudio, e, className, al, texto }) {
  const { t, simbolo, cobrar } = estudio, [m, setM] = useState(""), [va, setVa] = useState(false), [bien, setBien] = useState(0);
  useEffect(() => { if (!bien) return undefined; const id = setTimeout(() => setBien(0), 1300); return () => clearTimeout(id); }, [bien]);
  if (!e || e.falta <= 0) return null;
  const envia = async (ev) => { ev.preventDefault(); if (va) return; setVa(true); const si = await cobrar(e.id, m); setVa(false); if (si) { setM(""); setBien((x) => x + 1); al?.(); } };
  return (
    <form className={cl("b-cobro", className)} onSubmit={envia} aria-busy={va}>
      <label><span aria-hidden="true">{simbolo}</span><input value={m} onChange={(x) => setM(x.target.value)} inputMode="decimal" autoComplete="off" placeholder={t("Monto", "Amount")} aria-label={t(`Cuánto pagó ${e.cliente}`, `How much ${e.cliente} paid`)} data-testid="cobro-monto" /></label>
      <button type="button" className="b-todo" onClick={() => setM(String(e.falta))} data-testid="cobro-todo">{t("Todo", "All")}</button>
      <button type="submit" className="b-ok" disabled={va} data-testid="cobro-ok"><span className="b-cambio" data-bien={bien > 0 || undefined}><span>{texto || t("Cobrar", "Charge")}</span>{bien > 0 && <i key={bien}><Grafico tipo="bien" size={22} /></i>}</span></button>
    </form>
  );
}

// ── ficha ──
/** Un dato editable. children(input) permite envolverlo; sin él: <label><span>Nombre</span>input</label>. */
export function Campo({ f, k, estudio, className, conNombre = true }) {
  const c = CAMPOS.find((x) => x.k === k), nombre = estudio.t(c.es, c.en), v = f.borrador[k] ?? "";
  const p = { value: v, onChange: (x) => f.poner(k, x.target.value), "data-testid": `campo-${k}`, "aria-label": nombre, placeholder: c.tipo === "textarea" ? estudio.t("Notas…", "Notes…") : "—", autoComplete: "off" };
  return <label className={cl("b-campo", className)} data-campo={k} data-vacio={v === "" || undefined}>{conNombre && <span>{nombre}</span>}{c.tipo === "textarea" ? <textarea rows={2} {...p} /> : <input type={c.tipo} {...p} onKeyDown={(x) => { if (x.key === "Enter") { x.preventDefault(); f.guardar(); } }} min={c.tipo === "number" ? 0 : undefined} />}</label>;
}
/** Guardar: apagado sin cambios, «Guardando», y un instante de «Guardado». */
export function Guardar({ f, estudio, className }) {
  const { t } = estudio, va = f.ocupado === "guardar";
  return <button type="button" className={cl("b-guardar", className)} data-estado={va ? "va" : f.guardado && !f.sucio ? "listo" : f.sucio ? "falta" : "quieto"} disabled={!f.sucio || va} onClick={f.guardar} data-testid="ficha-guardar">{f.guardado && !f.sucio && <Check size={16} strokeWidth={3} aria-hidden="true" />}{va ? t("Guardando", "Saving") : f.guardado && !f.sucio ? t("Guardado", "Saved") : t("Guardar", "Save")}</button>;
}
const ico = (tipo) => <Grafico tipo={tipo} size={20} className="gr-toca" />, ICONOS = { pagado: ico("bien"), editar: ico("lapiz"), pdf: ico("hoja"), borrar: ico("borrar") };
/** Marcar pagado, PDF, editar todo (precio, paquete, impuesto) y eliminar. cual = lista de los que se quieren. */
export function Acciones({ f, estudio, className, cual = ["pagado", "editar", "pdf", "borrar"], iconos = ICONOS }) {
  const { t } = estudio, B = (id, tid, texto, al, apagado) => cual.includes(id) && <button key={id} type="button" className={`b-ac b-ac-${id}`} onClick={al} disabled={!!f.ocupado || apagado} data-testid={tid}>{iconos[id]}{texto}</button>;
  return <div className={cl("b-acciones", className)}>
    {f.e?.falta > 0 && B("pagado", "ficha-pagado", t("Marcar pagado", "Mark as paid"), f.marcarPagado)}
    {B("editar", "ficha-editar", t("Precio y más", "Price and more"), () => estudio.editar(f.r, f.recargar))}
    {B("pdf", "ficha-pdf", f.ocupado === "pdf" ? t("Creando", "Creating") : "PDF", f.pdf)}
    {B("borrar", "ficha-borrar", t("Eliminar", "Delete"), f.borrar)}
  </div>;
}
export function Mensaje({ f, estudio, className }) {
  const { t } = estudio, { formatMoney } = useSettings(), [oferta, setOferta] = useState(null), [paquetes, setPaquetes] = useState([]), [copiado, setCopiado] = useState(false);
  useEffect(() => { let si = true; getOfferSettings().then((o) => si && setOferta(o)).catch(() => {}); api.get("/offer/packages").then((r) => si && setPaquetes(r.data?.packages || [])).catch(() => {}); return () => { si = false; }; }, []);
  const arma = () => fillMessage(oferta?.message, messageData(f.r, { money: formatMoney, settings: oferta || {}, includes: paquetes.find((p) => p.name.toLowerCase() === (f.r.package_type || "").toLowerCase())?.includes || [] }));
  return <div className={cl("b-mensaje", className)}>
    <button type="button" data-testid="msj-copiar" onClick={async () => { await copyText(arma()); setCopiado(true); setTimeout(() => setCopiado(false), 1600); }}>{copiado ? <Grafico tipo="bien" size={20} className="b-fijo" /> : ico("copiar")}{copiado ? t("Copiado", "Copied") : t("Copiar mensaje", "Copy message")}</button>
    <button type="button" data-testid="msj-whatsapp" onClick={() => openWhatsApp(f.r.client_phone, arma(), oferta?.tax?.country)}>{ico("chat")}WhatsApp</button>
  </div>;
}
/** Quién va a este evento: pagar, quitar y agregar. persona(p, botones) dibuja a cada quien si se quiere distinto. */
export function EquipoFicha({ f, estudio, className, persona }) {
  const { t, dinero, simbolo } = estudio, [quien, setQuien] = useState(""), [pago, setPago] = useState(""), gente = f.e?.equipo || [];
  const agrega = async (ev) => { ev.preventDefault(); if (await f.equipo.agregar(quien, pago)) { setQuien(""); setPago(""); } };
  return <div className={cl("b-equipo", className)}>
    <ul>{gente.map((p) => { const bot = <span className="b-persona-bot"><button type="button" className="b-pagar" data-pagado={p.pagado || undefined} aria-pressed={p.pagado} onClick={() => f.equipo.alternarPago(p.id)} disabled={!!f.ocupado} data-testid={`fe-pagar-${p.id}`}>{p.pagado && <Check size={14} strokeWidth={3.5} aria-hidden="true" className="mv-palomita" />}{p.pagado ? t("Pagado", "Paid") : t("Pagar", "Pay")}</button><button type="button" className="b-x" onClick={() => f.equipo.quitar(p.id)} disabled={!!f.ocupado} aria-label={t(`Quitar a ${p.nombre}`, `Remove ${p.nombre}`)} data-testid={`fe-quitar-${p.id}`}><X size={15} /></button></span>;
      return <li key={p.id} data-pagado={p.pagado || undefined} data-testid={`fe-${p.id}`}>{persona ? persona(p, bot) : <><b>{p.nombre}</b><small>{p.rol}</small><span className="b-dinero">{dinero(p.pago)}</span>{bot}</>}</li>; })}</ul>
    {f.equipo.disponibles.length > 0 && <form onSubmit={agrega}>
      <select value={quien} onChange={(x) => setQuien(x.target.value)} aria-label={t("A quién asignas", "Who to assign")} data-testid="fe-socio"><option value="">{t("Agregar a alguien", "Add someone")}</option>{f.equipo.disponibles.map((s) => <option key={s.id} value={s.id}>{s.nombre}{s.rol ? `, ${s.rol}` : ""}</option>)}</select>
      {quien && <><label className="b-tarifa"><span aria-hidden="true">{simbolo}</span><input value={pago} onChange={(x) => setPago(x.target.value)} inputMode="decimal" placeholder={t("Su tarifa", "Their rate")} aria-label={t("Pago", "Payment")} data-testid="fe-pago" /></label><button type="submit" disabled={!!f.ocupado} data-testid="fe-agregar"><Plus size={16} aria-hidden="true" />{t("Agregar", "Add")}</button></>}
    </form>}
  </div>;
}
export function Lugares({ f, estudio, className }) {
  const { t } = estudio;
  return <div className={cl("b-lugares", className)}>{LUGARES.map((l, i) => { const v = f.lugares[i], mapa = enlaceMapa(v.waze_url), n = t(l.es, l.en);
    return <div key={l.k} className="b-lugar"><b>{n}</b><input value={v.address || ""} onChange={(x) => f.ponerLugar(l.k, "address", x.target.value)} placeholder={t("Dirección", "Address")} aria-label={`${n}: ${t("dirección", "address")}`} data-testid={`lugar-${l.k}`} /><span className="b-mapa"><input value={v.waze_url || ""} onChange={(x) => f.ponerLugar(l.k, "waze_url", x.target.value)} placeholder={t("Enlace de Waze o Maps", "Waze or Maps link")} aria-label={`${n}: ${t("enlace del mapa", "map link")}`} data-testid={`lugar-${l.k}-mapa`} />{mapa && <a href={mapa} target="_blank" rel="noreferrer" aria-label={t(`Abrir el mapa de ${n}`, `Open the ${n} map`)}><MapIcon size={16} /></a>}</span></div>; })}</div>;
}
export function Comprobantes({ f, estudio, className }) {
  const { t } = estudio, ref = useRef(null), [encima, setEncima] = useState(false), c = f.comprobantes, sube = f.ocupado === "subir";
  return <div className={cl("b-comprobantes", className)} data-encima={encima || undefined} onDragOver={(x) => { x.preventDefault(); setEncima(true); }} onDragLeave={() => setEncima(false)} onDrop={(x) => { x.preventDefault(); setEncima(false); c.subir(x.dataTransfer.files); }}>
    {c.lista.map((x) => <figure key={x.id} data-testid={`comp-${x.id}`}><a href={x.src} target="_blank" rel="noreferrer" aria-label={x.nombre || t("Comprobante", "Receipt")}>{x.pdf ? <FileText size={28} /> : <img src={x.src} alt="" loading="lazy" />}</a><button type="button" className="b-x" onClick={() => c.quitar(x.id)} aria-label={t("Eliminar comprobante", "Delete receipt")} data-testid={`comp-quitar-${x.id}`}><X size={14} /></button></figure>)}
    <button type="button" className="b-subir" onClick={() => ref.current.click()} disabled={sube}>{sube ? <Grafico tipo="nube" size={22} bucle /> : ico("clip")}{sube ? t("Subiendo", "Uploading") : t("Subir comprobante", "Upload receipt")}</button>
    <input ref={ref} type="file" hidden multiple accept="image/*,application/pdf" data-testid="comp-archivo" onChange={(x) => { const a = [...x.target.files]; x.target.value = ""; c.subir(a); }} />
  </div>;
}
/** Lo que se dice cuando la reserva no está o no cargó. */
export function SinFicha({ f, estudio, ir, className }) {
  const { t } = estudio;
  if (f.r) return null;
  if (!f.noExiste && !f.error) return <div className={cl("b-espera", className)} aria-busy="true" />;
  return <div className={cl("b-sin", className)} role="alert" data-testid="ficha-no-existe"><p>{f.noExiste ? t("Esta reserva ya no existe", "This booking no longer exists") : t("No se pudo cargar", "Could not load")}</p><button type="button" onClick={() => (f.noExiste ? ir("lista") : f.reintentar())}>{f.noExiste ? t("Ver reservas", "See bookings") : t("Reintentar", "Try again")}</button></div>;
}

// ── lista ──
export function Buscador({ l, estudio, className }) { return <input type="search" className={cl("b-buscar", className)} value={l.texto} onChange={(x) => l.setTexto(x.target.value)} placeholder={estudio.t("Buscar", "Search")} aria-label={estudio.t("Buscar por nombre, teléfono, lugar o notas", "Search by name, phone, venue or notes")} data-testid="lista-buscar" />; }
/** Mes / Próximas / Todas, y los dos filtros. */
export function Filtros({ l, estudio, className }) {
  const { t, nombreMes } = estudio, A = [["mes", nombreMes], ["proximas", t("Próximas", "Upcoming")], ["todas", t("Todas", "All")]];
  return <div className={cl("b-filtros", className)}>
    <span className="b-alcance" role="group" aria-label={t("Qué reservas", "Which bookings")}>{A.map(([k, n]) => <button key={k} type="button" aria-pressed={l.alcance === k && !l.texto} onClick={() => { l.setTexto(""); l.setAlcance(k); }} data-testid={`lista-${k}`}>{n}</button>)}</span>
    <select value={l.tipo} onChange={(x) => l.setTipo(x.target.value)} aria-label={t("Tipo de evento", "Event type")} data-testid="lista-tipo"><option value="">{t("Todo tipo", "Any type")}</option>{l.tipos.map((x) => <option key={x.k} value={x.k}>{x.nombre}</option>)}</select>
    <select value={l.estado} onChange={(x) => l.setEstado(x.target.value)} aria-label={t("Estado", "Status")} data-testid="lista-estado"><option value="">{t("Todo estado", "Any status")}</option>{l.estados.map((x) => <option key={x} value={x}>{x}</option>)}</select>
  </div>;
}

// ── metas ──
/** Una cifra que se toca para cambiarla. al(texto) guarda y devuelve si salió bien. */
export function Cifra({ valor, vacio, al, estudio, nombre, testid, className }) {
  const [abierta, setAbierta] = useState(false), [v, setV] = useState("");
  if (!abierta) return <button type="button" className={cl("b-cifra", className)} onClick={() => { setV(valor > 0 ? String(valor) : ""); setAbierta(true); }} aria-label={estudio.t(`Cambiar ${nombre}`, `Change ${nombre}`)} data-testid={testid}>{valor > 0 ? <Numero value={valor} format={estudio.dinero} /> : vacio || estudio.t("Poner meta", "Set goal")}</button>;
  return <form className={cl("b-cifra b-cifra-edita", className)} onSubmit={async (x) => { x.preventDefault(); if (await al(v)) setAbierta(false); }}><input autoFocus value={v} onChange={(x) => setV(x.target.value)} onKeyDown={(x) => x.key === "Escape" && setAbierta(false)} inputMode="decimal" aria-label={nombre} data-testid={`${testid}-valor`} /><button type="submit" aria-label={estudio.t("Guardar", "Save")} data-testid={`${testid}-ok`}><Check size={16} strokeWidth={3} /></button></form>;
}

// ── socios ──
/** { formulario, nuevo, editar(id), borrar(id) }: poner {formulario} en cualquier sitio de la pantalla. */
export function useSocios(estudio) {
  const { t, dinero, recargar } = estudio, [ed, setEd] = useState(null), crudo = (id) => (estudio.socios || []).find((s) => s.id === id);
  return {
    formulario: ed && <SocioForm socio={ed === "nuevo" ? null : ed} onClose={() => setEd(null)} onSaved={() => { setEd(null); recargar(); }} />,
    nuevo: () => setEd("nuevo"), editar: (id) => setEd(crudo(id) || null),
    borrar: async (id) => {
      const s = estudio.equipo.find((x) => x.id === id);
      if (!(await confirmar({ titulo: t(`¿Eliminar a ${s?.nombre}?`, `Delete ${s?.nombre}?`), detalle: s?.debe > 0 ? t(`Le debes ${dinero(s.debe)}.`, `You owe them ${dinero(s.debe)}.`) : undefined, si: t("Eliminar", "Delete") }))) return false;
      try { await deleteSocio(id); toast({ title: t("Socio eliminado", "Partner deleted") }); await recargar(); return true; } catch (e) { toast({ title: t("No se pudo eliminar", "Could not delete"), description: apiMsg(e), variant: "destructive" }); return false; }
    },
  };
}
/** Asignar a esta persona a un evento próximo. */
export function Asignar({ estudio, socio, className }) {
  const { t } = estudio, libres = estudio.todos.filter((e) => !e.pasado && e.estado !== "Completado" && !e.equipo.some((p) => p.id === socio.id));
  if (!libres.length) return null;
  return <select className={cl("b-asignar", className)} value="" onChange={(x) => x.target.value && estudio.asignar(x.target.value, socio.id)} aria-label={t(`Asignar a ${socio.nombre} a un evento`, `Assign ${socio.nombre} to an event`)} data-testid={`asignar-${socio.id}`}><option value="">{t("Asignar a…", "Assign to…")}</option>{libres.slice(0, 60).map((e) => <option key={e.id} value={e.id}>{e.fecha.split("-").reverse().join("/")} {e.cliente}</option>)}</select>;
}
