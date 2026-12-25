// Los motion graphics de Datos y de Actualizar.
import Escena, { A, En, Trazo } from "./Escena";

const NUBE = "M-52 34a30 30 0 0 1-3-60 42 42 0 0 1 80-7 34 34 0 0 1 4 67z";

/** PC y nube: las reservas viajan entre las dos cuando están conectadas. */
export function EscenaFlujo({ local = true, nube = false, mal = false, trabaja = false }) {
  const une = local && nube;
  return (
    <Escena nombre="flujo" trabaja={trabaja && !mal}>
      <path d="M238 86H400" className={`li ${une && !mal ? "" : "tenue"}`} strokeDasharray={une ? undefined : "2 13"} /><path d="M238 118H400" className={`li ${une && !mal ? "" : "tenue"}`} strokeDasharray={une ? undefined : "2 13"} />
      {une && !mal && <><path d="M238 86H400" pathLength="1" className="li li3 a-corre" style={{ "--v": 3, "--r": ".5s", strokeWidth: 12 }} /><path d="M400 118H238" pathLength="1" className="li li2 a-corre" style={{ "--v": 3, "--r": ".9s", strokeWidth: 12 }} /></>}
      {mal && <A c="sello" r={0.5}><circle cx="319" cy="102" r="24" className="c2 b" /><path d="M310 93l18 18M328 93l-18 18" className="li lipa" /></A>}
      <En y={local ? 0 : 12} style={{ opacity: local ? 1 : 0.38 }}><A c="izq">
        <rect x="70" y="34" width="156" height="104" rx="12" className="ma b" /><rect x="80" y="44" width="136" height="84" rx="5" className="pa" /><path d="M128 138h40l10 26h-60z" className="ma" />
        {[0, 1, 2, 3, 4, 5].map((i) => <A key={i} c="sale" r={0.35 + i * 0.07}><rect x={90 + (i % 3) * 40} y={53 + Math.floor(i / 3) * 34} width="34" height="28" rx="5" className={["c1", "c3", "c2", "c4", "c1", "c3"][i]} /></A>)}
      </A></En>
      <En x={500} y={nube ? 100 : 112} style={{ opacity: nube ? 1 : 0.38 }}><A c="der"><path d={NUBE} transform="translate(12 0) scale(1.45)" className="c4 b" /><path d="M-30 22L-2-8l28 30M-2-6v44" className="li lipa" style={{ strokeWidth: 8 }} /></A></En>
    </Escena>
  );
}

/** La caja fuerte y sus copias: cae una nueva al crearla; la rueda gira mientras trabaja. */
export function EscenaCopias({ n = 0, trabaja = "" }) {
  const v = Math.min(9, n);
  return (
    <Escena nombre="copias" baja>
      <A c="izq"><rect x="60" y="22" width="156" height="146" rx="16" className="c1 b" /><rect x="76" y="38" width="124" height="114" rx="9" className="ti" opacity=".2" /><rect x="78" y="168" width="26" height="12" rx="3" className="ma" /><rect x="172" y="168" width="26" height="12" rx="3" className="ma" />
        <circle cx="138" cy="95" r="37" className="pa b" /><g className={trabaja ? "a-sin" : "a-gira"}><circle cx="138" cy="95" r="26" fill="none" /><path d="M138 69v52M115 82l46 26M161 82l-46 26" className="li liti" /></g><circle cx="138" cy="95" r="9" className="c3 b" /></A>
      <rect x="244" y="170" width="1000" height="5" className="so" opacity=".18" />
      {Array.from({ length: v }, (_, i) => { const k = n - v + i, ult = i === v - 1; return (
        <En key={k} x={268 + i * 38} y={170}><A c="cae" r={0.15 + i * 0.05}><path d="M-15 0V-92a7 7 0 0 1 7-7H8l17 17V0z" transform="translate(-4 0)" className={`${ult ? "c3" : "pa"} b`} /><rect x="-12" y="-72" width="22" height="7" rx="3.500" className="ti" opacity=".28" /><rect x="-12" y="-58" width="15" height="7" rx="3.500" className="ti" opacity=".28" />{ult && <path d="M-9-24l6 6L10-32" className="li liti" />}</A></En>); })}
      {!v && <rect x="262" y="70" width="60" height="98" rx="8" className="li tenue" strokeDasharray="8 10" />}
    </Escena>
  );
}

/** Una hoja que se vuelve Excel o PDF, y otra que entra. */
export function EscenaExportar({ haciendo = "" }) {
  const sale = (k) => ({ escala: haciendo === k ? 1.18 : 1 });
  return (
    <Escena nombre="exportar" baja trabaja={!!haciendo}>
      <path d="M160 100H262" className="li tenue" /><path d="M160 100H262" pathLength="1" className="li li1 a-corre" style={{ "--r": ".5s", strokeWidth: 9 }} />
      <path d="M378 82C424 82 430 58 470 58M378 118C424 118 430 142 470 142" className="li tenue" /><path d="M378 82C424 82 430 58 470 58" pathLength="1" className="li li4 a-corre" style={{ "--r": ".9s", strokeWidth: 9 }} /><path d="M378 118C424 118 430 142 470 142" pathLength="1" className="li li2 a-corre" style={{ "--r": "1.1s", strokeWidth: 9 }} />
      <En x={110} y={100} {...sale("csv")}><A c="izq"><path d="M-34-44H14L36-22V44H-34z" className="pa b" /><path d="M14-44v22h22z" className="ti" opacity=".25" /><text y="16" className="ti" fontSize="20" textLength="46" lengthAdjust="spacingAndGlyphs">CSV</text></A></En>
      <A c="sale" r={0.15}><rect x="270" y="34" width="100" height="132" rx="12" className="c1 b" />{[56, 80, 104, 128].map((y, i) => <g key={y}><rect x="284" y={y} width="16" height="14" rx="4" className={["c3", "c2", "c4", "c3"][i]} /><rect x="307" y={y + 2} width={[48, 36, 50, 30][i]} height="9" rx="4.500" className="pa" /></g>)}</A>
      <En x={520} y={54} {...sale("xlsx")}><A c="der" r={0.25}><rect x="-48" y="-36" width="96" height="70" rx="9" className="c4 b" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={-39 + (i % 3) * 27} y={-27 + Math.floor(i / 3) * 28} width="24" height="24" rx="3" className="pa" />)}</A></En>
      <En x={520} y={146} {...sale("pdf")}><A c="der" r={0.35}><rect x="-48" y="-34" width="96" height="70" rx="9" className="c2 b" /><text y="2" className="ti" fontSize="28" textLength="58" lengthAdjust="spacingAndGlyphs">PDF</text></A></En>
    </Escena>
  );
}

/** Los dos programas se enchufan; al conectar, los pagos pasan de uno a otro. */
export function EscenaConexion({ on = false, listo = true, trabaja = false }) {
  const d = on ? 0 : 34;
  return (
    <Escena nombre="conexion" baja trabaja={trabaja && on}>
      <A c="izq"><rect x="44" y="34" width="150" height="132" rx="13" className="pa b" /><rect x="44" y="34" width="150" height="30" rx="13" className="c1 b" />{[0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={58 + (i % 3) * 42} y={78 + Math.floor(i / 3) * 40} width="36" height="32" rx="6" className={i === 2 ? "c3" : i === 3 ? "c2" : "ti"} opacity={i === 2 || i === 3 ? 1 : 0.13} />)}</A>
      <A c="der"><g opacity={listo ? 1 : 0.4}><rect x="446" y="34" width="150" height="132" rx="13" className="pa b" /><rect x="446" y="34" width="150" height="30" rx="13" className="c4 b" /><path d="M482 78h78v76l-13-9-13 9-13-9-13 9-13-9-13 9z" className="c3 b" /><rect x="496" y="92" width="50" height="8" rx="4" className="ti" /><rect x="496" y="108" width="32" height="8" rx="4" className="ti" opacity=".4" /></g></A>
      <path d={`M194 100H${300 - d}`} className="li" style={{ strokeWidth: 8, d: `path("M194 100H${300 - d}")`, transition: "d .6s var(--cu)" }} /><path d={`M446 100H${340 + d}`} className="li" style={{ strokeWidth: 8, d: `path("M446 100H${340 + d}")`, transition: "d .6s var(--cu)" }} />
      <En x={-d}><rect x="282" y="78" width="32" height="44" rx="8" className="c1 b" /><rect x="313" y="86" width="16" height="7" rx="2" className="so" /><rect x="313" y="107" width="16" height="7" rx="2" className="so" /></En>
      <En x={d}><rect x="326" y="78" width="32" height="44" rx="8" className="c4 b" /></En>
      {on && <g>{[0, 0.3].map((r) => <circle key={r} cx="320" cy="100" r="50" className="li li3 a-onda" style={{ "--r": `${0.35 + r}s` }} />)}<path d="M446 100H194" pathLength="1" className="li li3 a-corre" style={{ "--v": 3, "--r": ".7s", strokeWidth: 11 }} /></g>}
    </Escena>
  );
}

/** Actualizar: busca, baja bloque a bloque, se arma y queda al día. */
export function EscenaActualizar({ estado = "latest", pct = 0 }) {
  const baja = estado === "downloading", arma = estado === "installing", listo = estado === "ready", hay = estado === "available", lleno = baja ? Math.round((pct / 100) * 20) : listo || arma ? 20 : 0;
  return (
    <Escena nombre="actualizar" trabaja={baja || arma || estado === "checking"}>
      {estado === "checking" && <g>{[80, 54, 28].map((r) => <circle key={r} cx="320" cy="100" r={r} className="li" opacity=".35" />)}<g className="a-sin" style={{ transformBox: "view-box", transformOrigin: "320px 100px" }}><path d="M320 100V20a80 80 0 0 1 72 45z" className="c1" opacity=".55" /><path d="M320 100V20" className="li li1" /></g>{[[352, 58, "c3"], [276, 128, "c2"], [366, 132, "c4"]].map(([x, y, c], i) => <A key={c} c="sale" r={0.4 + i * 0.35}><circle cx={x} cy={y} r="9" className={`${c} b`} /></A>)}</g>}
      {estado === "latest" && <g>{[[196, 60, "c2"], [444, 52, "c3"], [172, 134, "c3"], [470, 138, "c4"], [236, 162, "c4"], [404, 166, "c2"], [230, 32, "c1"], [410, 26, "c1"]].map(([x, y, c], i) => <A key={i} c="vuela" r={0.45 + i * 0.03} style={{ "--dx": `${320 - x}px`, "--dy": `${100 - y}px` }}><rect x={x - 9} y={y - 9} width="18" height="18" rx={i % 2 ? 9 : 4} className={`${c} b`} /></A>)}<A c="sello" r={0.1}><path d="M320 18l62 22v52c0 42-26 72-62 88-36-16-62-46-62-88V40z" className="ok b" /></A><Trazo d="M292 98l20 20 38-42" c="lipa" r={0.45} style={{ "--r": ".45s", strokeWidth: 13 }} /></g>}
      {(hay || baja || listo || arma) && <g>
        <A c={hay ? "cae" : "ve"} r={0.05}><rect x="262" y="58" width="116" height="100" rx="10" className="ma b" />
          {Array.from({ length: 20 }, (_, i) => { const f = 3 - Math.floor(i / 5), si = i < lleno || hay; return <rect key={i} x={268 + (i % 5) * 21.200} y={64 + f * 22.500} width="19" height="20" rx="3" className={si ? ["c1", "c3", "c2", "c4"][(i + f) % 4] : "pa"} opacity={si ? 1 : 0.14} />; })}
        </A>
        {baja && <g><path d="M320-6V52" pathLength="1" className="li li3 a-corre" style={{ strokeWidth: 12 }} /></g>}
        {(hay || listo) && <A c="cae" r={0.35}><rect x="254" y="44" width="132" height="24" rx="7" className="c1 b" /><path d="M320 44c-26-34-48-16-32-4 8 6 32 4 32 4s24 2 32-4c16-12-6-30-32 4z" className="c3 b" /></A>}
        {arma && <g className="a-sin" style={{ transformBox: "view-box", transformOrigin: "448px 108px" }}><path d="M448 70l8 14 16-3-1 16 14 9-13 10 4 16-16 0-8 14-10-13-16 5-1-16-14-8 11-12-6-15 16-1z" className="c3 b" /><circle cx="448" cy="108" r="12" className="fo" /></g>}
      </g>}
      {estado === "error" && <A c="mece"><path d={NUBE} transform="translate(330 104) scale(1.7)" className="c2 b" /><path d="M306 84l30 30M336 84l-30 30" className="li lipa" style={{ strokeWidth: 11 }} /></A>}
    </Escena>
  );
}

const Compu = ({ x, r, c, c2 }) => <En x={x} y={96}><A c="sale" r={r}><rect x="-52" y="-42" width="104" height="72" rx="9" className="ma b" /><rect x="-45" y="-35" width="90" height="58" rx="4" className="pa" /><rect x="-38" y="-28" width="34" height="19" rx="3" className={c} /><rect x="4" y="-28" width="34" height="44" rx="3" className={c2} /><rect x="-38" y="-3" width="34" height="19" rx="3" className="c3" /><path d="M-14 30h28l7 18h-42z" className="ma" /></A></En>;
/** Dos equipos iguales: por la nube (los dos solos) o con un enlace (el tuyo encendido). */
export function EscenaEquipos({ via = "cloud" }) {
  const nube = via === "cloud", ida = nube ? "M136 84C190 20 250 24 320 52C390 24 450 20 504 84" : "M160 96H480";
  return (
    <Escena nombre="equipos" baja>
      <g key={via}><path d={ida} className="li tenue" /><path d={ida} pathLength="1" className="li li3 a-corre" style={{ "--v": 3, "--r": ".5s", strokeWidth: 11 }} />
        {nube ? <A c="cae" r={0.2}><path d={NUBE} transform="translate(322 78) scale(1.05)" className="c4 b" /></A> : <A c="sale" r={0.2}><circle cx="320" cy="96" r="34" className="c1 b" /><path d="M313 103l14-14M308 96l-5 5a9 9 0 0 0 13 13l5-5M332 96l5-5a9 9 0 0 0-13-13l-5 5" className="li" style={{ stroke: "var(--p-e1-tinta, #fff)" }} /></A>}</g>
      <Compu x={96} r={0} c="c1" c2="c2" /><Compu x={544} r={0.12} c="c1" c2="c2" />
    </Escena>
  );
}

/** Los datos pasan de una carpeta a otra; al mudarlos no paran. */
export function EscenaCarpeta({ trabaja = false }) {
  const Hojas = [["c1", 0], ["c3", 0.16], ["c2", 0.32]];
  return (
    <Escena nombre="carpeta" baja trabaja={trabaja}>
      <A c="izq"><path d="M70 66a12 12 0 0 1 12-12h36l14 15h68a12 12 0 0 1 12 12v74a12 12 0 0 1-12 12H82a12 12 0 0 1-12-12z" className="ma b" opacity=".55" /></A>
      <A c="der"><path d="M428 66a12 12 0 0 1 12-12h36l14 15h68a12 12 0 0 1 12 12v74a12 12 0 0 1-12 12H440a12 12 0 0 1-12-12z" className="c1 b" /></A>
      {Hojas.map(([c, r], i) => <En key={c} x={468 + i * 30} y={84 - (i % 2) * 6}><A c="vuela" r={0.45 + r} style={{ "--dx": "-356px", "--dy": "14px" }}><rect x="-19" y="-26" width="38" height="52" rx="5" className={`${c === "c1" ? "pa" : c} b`} /><path d="M-10-12h20M-10-1h12" className="li liti" style={{ strokeWidth: 4 }} /></A></En>)}
      <A c="der"><path d="M420 100h158l-12 58a12 12 0 0 1-12 9H440a12 12 0 0 1-12-12z" className="c1 b" /><path d="M420 100h158l-12 58a12 12 0 0 1-12 9H440a12 12 0 0 1-12-12z" className="pa" opacity=".16" /></A>
      <path d="M236 110H400" className="li tenue" strokeDasharray="2 13" /><path d="M236 110H400" pathLength="1" className="li li3 a-corre" style={{ "--v": 2, "--r": ".3s", strokeWidth: 10 }} />
    </Escena>
  );
}
