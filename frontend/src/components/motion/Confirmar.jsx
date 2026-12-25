// Preguntas de la app, en vez de la ventana gris del navegador («localhost dice…»): un dibujo, una frase y dos botones.
//   if (!(await confirmar({ titulo: "¿Eliminar a Ana?", detalle: "No se puede deshacer.", si: "Eliminar" }))) return;
// Enter no confirma lo que borra: el foco empieza en Cancelar.
import { useEffect, useRef, useState } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useSettings } from "@/context/SettingsContext";
import { COLOR } from "@/lib/avisos";
import { escucharPreguntas } from "@/lib/confirmar";
import Grafico from "./Grafico";

// lo que no borra ni cobra toma el acento de la interfaz puesta (--p-acento); en la clásica, el violeta de siempre
const PROPIO = `var(--p-acento, ${COLOR.violeta})`, TONO = { borrar: COLOR.rojo, cobro: COLOR.verde };
export default function Confirmar() {
  const es = useSettings().language !== "en", [p, setP] = useState(null), hecha = useRef(null);
  useEffect(() => escucharPreguntas((q) => { hecha.current?.(false); hecha.current = q.responde; setP({ ...q, abierta: true }); }), []);
  const responde = (v) => { const r = hecha.current; hecha.current = null; setP((q) => q && { ...q, abierta: false }); r?.(v); };
  const tipo = p?.tipo || "borrar", color = TONO[tipo] || PROPIO, letra = TONO[tipo] ? "#fff" : "var(--p-acento-tinta, #fff)";
  return (
    <AlertDialog open={!!p?.abierta} onOpenChange={(v) => { if (!v) responde(false); }}>
      <AlertDialogContent className="max-w-sm rounded-4xl p-7 text-center z-[1100]" data-testid="confirmar">
        <div className="pregunta-dibujo" style={{ "--c": color, "--gr-fondo": color, color: letra }}><Grafico tipo={tipo} size={56} /></div>
        <AlertDialogTitle className="mt-1 text-2xl font-black tracking-tight leading-tight text-slate-900 text-balance">{p?.titulo}</AlertDialogTitle>
        <AlertDialogDescription className={p?.detalle ? "text-sm text-slate-600 text-balance" : "sr-only"}>{p?.detalle || p?.titulo}</AlertDialogDescription>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <AlertDialogCancel className="mt-0 h-12 rounded-2xl font-bold" data-testid="confirmar-no">{es ? "Cancelar" : "Cancel"}</AlertDialogCancel>
          <AlertDialogAction className="h-12 rounded-2xl font-bold" style={{ background: color, color: letra }} onClick={() => responde(true)} data-testid="confirmar-si">{p?.si || (es ? "Sí" : "Yes")}</AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
