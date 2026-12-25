import { useToastState } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"
import Grafico from "@/components/motion/Grafico"
import { dibujoDe, limpio } from "@/lib/avisos"

// Un dibujo y dos o tres palabras. La explicación solo se ve cuando algo falló o hay que decidir;
// si no, queda al pasar el ratón y para los lectores de pantalla.
export function Toaster() {
  const { toasts } = useToastState()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, soloVoz, grafico, className = "", ...props }) {
        const d = dibujoDe({ title, variant: props.variant, grafico }), explica = description && (props.variant === "destructive" || action);
        return (
          <Toast key={id} {...props} variant={undefined} className={soloVoz ? "sr-only" : `aviso-caja border-0 ${className}`} title={!explica && typeof description === "string" ? description : undefined}>
            <span className="aviso-dibujo" data-tipo={d.tipo} style={{ "--c": d.color, "--gr-fondo": d.color }}><Grafico key={id + d.tipo} tipo={d.tipo} size={34} /></span>
            <div className="grid gap-0.5 min-w-0 flex-1 pr-3">
              {title && <ToastTitle className="text-[15px] font-bold leading-snug">{limpio(title)}</ToastTitle>}
              {description && <ToastDescription className={explica ? "text-xs leading-snug text-white/80" : "sr-only"}>{description}</ToastDescription>}
            </div>
            {action}
            {action && props.duration > 0 && <i className="aviso-tiempo" style={{ animationDuration: `${props.duration}ms` }} aria-hidden="true" />}
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}
