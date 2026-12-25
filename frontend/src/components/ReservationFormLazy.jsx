// El formulario de reserva se carga al abrirlo (App.jsx lo adelanta en cuanto la app está quieta):
// antes sus ~70 KB entraban en la primera pantalla aunque nadie fuera a crear una reserva.
import { Suspense } from "react";
import { lazyPage } from "@/lib/lazyPage";

export const loadReservationForm = () => import("@/components/ReservationForm");
const Form = lazyPage(loadReservationForm);

export default function ReservationForm(props) {
  return <Suspense fallback={null}><Form {...props} /></Suspense>;
}
