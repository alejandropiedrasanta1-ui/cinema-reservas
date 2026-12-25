// Dibujos animados que cuentan lo que hace la app sin explicarlo: cobrar llena una moneda, guardar mete una
// ficha en la carpeta, copiar separa dos hojas… Son SVG con CSS (grafico.css): no gastan nada en reposo.
//   <Grafico tipo="cobro" size={48} />          se dibuja una vez
//   <Grafico tipo="copia" size={96} bucle />    se repite mientras dura el proceso
import "./grafico.css";
import { memo } from "react";

const T = { fill: "none", stroke: "currentColor", strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" };
const Trazo = ({ d, r = 0, c = "gr-traza", ...p }) => <path d={d} pathLength="1" className={c} style={{ "--r": `${r}s` }} {...T} {...p} />;
const Bien = ({ r = 0.45, d = "M36 51l9 9 19-20" }) => <Trazo d={d} r={r} strokeWidth="7" />;

const DIBUJOS = {
  bien: <><circle cx="50" cy="50" r="34" pathLength="1" className="gr-traza" {...T} /><Bien /></>,
  cobro: <><circle cx="50" cy="50" r="34" opacity=".28" {...T} strokeWidth="7" /><circle cx="50" cy="50" r="34" pathLength="1" className="gr-llena" {...T} strokeWidth="7" /><g className="gr-gira"><text x="50" y="63" textAnchor="middle" className="gr-q">Q</text></g><g className="gr-chispa"><circle cx="50" cy="6" r="3.500" /><circle cx="90" cy="28" r="3.500" /><circle cx="88" cy="74" r="3.500" /><circle cx="12" cy="74" r="3.500" /><circle cx="10" cy="28" r="3.500" /></g></>,
  reserva: <><rect x="18" y="24" width="64" height="60" rx="12" {...T} /><path d="M18 42h64M36 16v14M64 16v14" {...T} /><rect x="43" y="51" width="22" height="22" rx="6" className="gr-salta" style={{ "--r": ".25s" }} fill="currentColor" /></>,
  guardar: <><path d="M16 40V30a8 8 0 0 1 8-8h16l8 9h28a8 8 0 0 1 8 8v3" opacity=".5" {...T} /><rect x="36" y="16" width="28" height="34" rx="6" className="gr-cae" fill="currentColor" /><path d="M14 44h72l-6 34a8 8 0 0 1-8 7H28a8 8 0 0 1-8-7z" className="gr-tapa" fill="var(--gr-fondo, #6b3bd1)" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" /></>,
  copia: <><rect x="22" y="16" width="44" height="54" rx="9" className="gr-hoja-a" {...T} /><rect x="34" y="30" width="44" height="54" rx="9" className="gr-hoja-b" fill="currentColor" /></>,
  restaurar: <><Trazo d="M24 50a27 27 0 1 0 9-20" c="gr-traza gr-atras" /><Trazo d="M34 14l-2 17 17 2" r={0.3} /><Trazo d="M50 36v16l11 7" r={0.45} /></>,
  nube: <><path d="M30 68a16 16 0 0 1-1-32 22 22 0 0 1 42-3 18 18 0 0 1 1 35z" {...T} /><g className="gr-sube"><path d="M50 62V44M41 52l9-9 9 9" {...T} /></g></>,
  sincro: <g className="gr-gira-todo"><Trazo d="M22 46a29 29 0 0 1 51-14M78 54a29 29 0 0 1-51 14" /><path d="M76 16v17H59M24 84V67h17" {...T} /></g>,
  actualizar: <><path d="M20 58v14a9 9 0 0 0 9 9h42a9 9 0 0 0 9-9V58" {...T} /><g className="gr-baja"><path d="M50 16v40M33 42l17 17 17-17" {...T} /></g></>,
  borrar: <><path d="M26 32l5 46a8 8 0 0 0 8 7h22a8 8 0 0 0 8-7l5-46" {...T} /><path d="M18 30h64M40 30v-8a6 6 0 0 1 6-6h8a6 6 0 0 1 6 6v8" className="gr-tapadera" {...T} /></>,
  copiar: <><rect x="34" y="34" width="46" height="46" rx="10" className="gr-salta" fill="currentColor" /><path d="M24 64a8 8 0 0 1-4-7V28a8 8 0 0 1 8-8h29a8 8 0 0 1 7 4" {...T} /></>,
  equipo: <><circle cx="38" cy="36" r="13" {...T} /><path d="M14 82a24 24 0 0 1 48 0" {...T} /><g className="gr-entra"><circle cx="70" cy="40" r="10" fill="currentColor" /><path d="M66 60a20 20 0 0 1 22 20" {...T} /></g></>,
  foto: <><rect x="14" y="28" width="72" height="54" rx="12" {...T} /><path d="M36 28l5-10h18l5 10" {...T} /><circle cx="50" cy="55" r="14" className="gr-iris" fill="currentColor" /></>,
  correo: <g className="gr-vuela"><path d="M84 18L14 46l28 10 10 28z" {...T} /><path d="M84 18L42 56" {...T} /></g>,
  meta: <><circle cx="50" cy="50" r="34" {...T} /><circle cx="50" cy="50" r="18" {...T} /><circle cx="50" cy="50" r="7" className="gr-salta" fill="currentColor" /></>,
  estilo: <><circle cx="50" cy="50" r="34" {...T} /><path d="M50 16a34 34 0 0 1 0 68z" className="gr-voltea" fill="currentColor" /></>,
  hoja: <><path d="M28 14h30l18 18v46a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8V22a8 8 0 0 1 8-8z" {...T} /><Trazo d="M34 48h32M34 60h32M34 72h18" r={0.2} /></>,
  lapiz: <><g className="gr-escribe"><path d="M64 16l20 20-46 46-25 5 5-25z" {...T} /><path d="M54 27l20 20" {...T} /></g><Trazo d="M52 87h34" r={0.2} /></>,
  chat: <><path d="M20 82l6-20a32 32 0 1 1 13 13z" {...T} /><g className="gr-puntos" fill="currentColor"><circle cx="38" cy="47" r="4.500" /><circle cx="53" cy="47" r="4.500" /><circle cx="68" cy="47" r="4.500" /></g></>,
  clip: <><Trazo d="M74 44L46 72a14 14 0 0 1-20-20l34-34a10 10 0 0 1 14 14L42 64a4 4 0 0 1-6-6l26-26" /></>,
  llave: <><circle cx="36" cy="62" r="18" {...T} /><g className="gr-entra"><path d="M49 49l31-31M68 30l10 10M58 40l7 7" {...T} /></g></>,
  error: <g className="gr-niega"><circle cx="50" cy="50" r="34" {...T} /><path d="M38 38l24 24M62 38L38 62" {...T} strokeWidth="7" /></g>,
  pregunta: <><circle cx="50" cy="50" r="34" {...T} /><Trazo d="M40 41a10.500 10.500 0 1 1 15 9.500c-3.500 1.800-5 3.700-5 7.500" r={0.15} /><circle cx="50" cy="69" r="4" className="gr-salta" fill="currentColor" style={{ "--r": ".45s" }} /></>,
  buscar: <g className="gr-busca"><circle cx="44" cy="44" r="24" {...T} /><path d="M62 62l20 20" {...T} strokeWidth="8" /></g>,
  info: <><circle cx="50" cy="50" r="34" {...T} /><Trazo d="M50 48v20" r={0.2} strokeWidth="7" /><circle cx="50" cy="34" r="4.500" className="gr-salta" fill="currentColor" /></>,
};

function Grafico({ tipo = "bien", size = 48, bucle = false, className = "", style }) {
  return <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className={`grafico ${bucle ? "gr-bucle" : ""} ${className}`} style={style}>{DIBUJOS[tipo] || DIBUJOS.bien}</svg>;
}
export default memo(Grafico);
