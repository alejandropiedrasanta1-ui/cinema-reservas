// Los motion graphics de Ajustes: uno por opción, con lo que hay puesto en ese momento.
import { CalendarHeart, Mail, Monitor, Send, Smartphone } from "lucide-react";
import Escena, { A, Cuenta, En, Trazo } from "./Escena";

const corta = (s, n) => (String(s || "").length > n ? `${String(s).slice(0, n - 1).trim()}…` : String(s || ""));
const Caja = ({ x, y, w, h, r = 6, c = "pa", ...p }) => <rect x={x} y={y} width={w} height={h} rx={r} style={{ x, y, width: w, height: h }} className={`${c} b e-mide`} {...p} />;
const C = ["c1", "c2", "c3", "c4"];

/** Cada paquete es una caja: más alta cuanto más cuesta, con una hoja por cada cosa que incluye. */
export function EscenaPaquetes({ lista = [], simbolo = "" }) {
  const v = lista.slice(0, 6), n = v.length, paso = Math.min(150, 600 / Math.max(1, n)), x0 = 320 - (paso * (n - 1)) / 2, max = Math.max(...v.map((p) => p.price), 0), w = Math.min(100, paso - 16);
  return (
    <Escena nombre="paquetes">
      <rect x="-400" y="160" width="1440" height="5" className="so" opacity=".18" />
      {!n && <><rect x="270" y="78" width="100" height="82" rx="8" className="li" strokeDasharray="9 11" /><path d="M320 104v30M305 119h30" className="li li1" /></>}
      {v.map((p, i) => {
        const h = 58 + (max ? 46 * (p.price / max) : 14), t = i * 0.1, e = p.name || " ";
        return (
          <En key={p.id} x={x0 + paso * i} y={160}>
            <A c="cae" r={t}><A c="aplasta" r={t}>
              {Array.from({ length: Math.min(4, p.n) }, (_, j) => <A key={j} c="sube" r={t + 0.6 + j * 0.07}><rect x={-w / 2 + 8 + (j * (w - 38)) / 3} y={-h - 16 - (j % 2) * 7} width="22" height="44" rx="3" className="pa b" /></A>)}
              <Caja x={-w / 2} y={-h} w={w} h={h} r={5} c={C[i % 4]} />
              <Caja x={-w / 2 - 4} y={-h - 3} w={w + 8} h={15} r={4} c={C[i % 4]} />
              <Caja x={-w / 2 - 4} y={-h - 3} w={w + 8} h={15} r={4} c="ti" opacity=".2" />
              <Caja x={-w / 2 + 9} y={-h / 2 - 7} w={w - 18} h={26} r={4} />
              <En y={-h / 2 + 7}><text className="ti" fontSize={p.price > 99999 ? 12 : 15}>{simbolo}{Number(p.price || 0).toLocaleString("en-US")}</text></En>
            </A></A>
            <A c="ve" r={t + 0.4}><text y="21" className="so ch" fontSize="15">{corta(e, Math.floor(paso / 8.5))}</text></A>
          </En>
        );
      })}
    </Escena>
  );
}

/** Los tipos de evento con su icono y su color; los ocultos se quedan pequeños y apagados. */
export function EscenaTipos({ lista = [] }) {
  const v = lista.slice(0, 9), n = v.length, paso = Math.min(112, 610 / Math.max(1, n)), x0 = 320 - (paso * (n - 1)) / 2, r = Math.min(40, paso * 0.42);
  return (
    <Escena nombre="tipos">
      {v.map(({ id, nombre, color, Icono = CalendarHeart, oculto }, i) => (
        <En key={id} x={x0 + paso * i} y={i % 2 ? 100 : 78} escala={oculto ? 0.6 : 1} style={{ opacity: oculto ? 0.4 : 1 }}>
          <A c="cae" r={i * 0.07}><A c="aplasta" r={i * 0.07}>
            <circle r={r} className="b" style={{ fill: color, transition: "fill .35s" }} /><Icono x={-r * 0.52} y={-r * 0.52} size={r * 1.04} color="#fff" strokeWidth={2.2} />
          </A></A>
          <A c="ve" r={0.4 + i * 0.05}><text y={r + 19} className="so ch" fontSize="13.500">{corta(nombre, Math.floor(paso / 7))}</text></A>
        </En>
      ))}
    </Escena>
  );
}

/** El precio y el trozo que se le suma: crece con el porcentaje y se despega si no está puesto. */
export function EscenaImpuesto({ tasa = 0, puesto = false, fmt = String }) {
  const t = Math.max(0, Math.min(100, tasa)), w = Math.min(190, t * 3), total = puesto || !t ? 500 * (1 + t / 100) : 500, x0 = 120 - w / 3;
  return (
    <Escena nombre="impuesto"><En x={x0}>
      <A c="izq"><Caja x={0} y={42} w={300} h={70} r={9} /><text x="150" y="78" className="ti" fontSize="34">{fmt(500)}</text></A>
      <A c="cae" r={0.35}><En x={304} y={puesto ? 42 : 14} giro={puesto ? 0 : 4} style={{ opacity: t ? (puesto ? 1 : 0.55) : 0 }}><Caja x={0} y={0} w={w} h={70} r={9} c="c1" /></En></A>
      <En x={304 + w + 16} y={puesto ? 78 : 50} style={{ opacity: t ? 1 : 0 }}><text className="so iz" fontSize="30">{t} %</text></En>
      <Caja x={0} y={124} w={300 + (puesto && t ? w + 4 : 0)} h={7} r={3.5} c="so" />
      <Cuenta v={total} f={(x) => fmt(Math.round(x * 100) / 100)} x="0" y="164" className="so iz" fontSize="44" />
      {!t && <A c="ve" r={0.5}><rect x="308" y="45" width="90" height="64" rx="9" className="li tenue" strokeDasharray="8 10" /></A>}
    </En></Escena>
  );
}

const CORTO = { cliente: "Cliente", evento: "Evento", paquete: "Paquete", incluye: "Incluye", fecha: "Fecha", hora: "Hora", lugar: "Lugar", invitados: "Invitados", total: "Total", precio: "Precio", impuesto: "Impuesto", desglose: "Desglose", anticipo: "Anticipo", saldo: "Saldo", empresa: "Empresa", telefono_empresa: "Teléfono" };
/** Los datos de la reserva vuelan al mensaje: aparece uno por cada dato que usa el texto. */
export function EscenaMensaje({ usadas = [], guardado = 0 }) {
  let x = 0, y = 0;
  const fichas = usadas.map((k) => { const t = CORTO[k] || k, w = t.length * 7.7 + 18; if (x + w > 236) { x = 0; y += 30; } const f = { k, t, w, x, y }; x += w + 6; return f; }).filter((f) => f.y <= 90);
  const alto = fichas.length ? fichas[fichas.length - 1].y + 24 : 24;
  return (
    <Escena nombre="mensaje">
      <A c="izq"><rect x="44" y="34" width="170" height="132" rx="12" className="pa b" /><rect x="44" y="34" width="170" height="34" rx="12" className="c2 b" />{[84, 104, 124, 144].map((q, i) => <rect key={q} x="62" y={q} width={[120, 86, 132, 70][i]} height="9" rx="4.500" className="ti" opacity=".2" />)}</A>
      <Trazo d="M226 100C262 60 292 60 320 92" r={0.4} strokeDasharray="1" /><Trazo d="M306 78l16 17-23 5" r={0.95} dur={0.25} />
      <A c="der"><path d="M336 218V44a22 22 0 0 1 22-22h236a22 22 0 0 1 22 22v174z" className="ma b" /><path d="M346 218V46a14 14 0 0 1 14-14h232a14 14 0 0 1 14 14v172z" className="pa" /></A>
      <A c="sale" r={0.35}><Caja x={352} y={46} w={252} h={alto + 18} r={14} c="c1" /></A>
      {fichas.map((f, i) => <En key={f.k} x={360 + f.x + f.w / 2} y={67 + f.y}><A c="vuela" r={0.5 + i * 0.06} style={{ "--dx": "-270px", "--dy": `${40 - f.y}px` }}><rect x={-f.w / 2} y="-12" width={f.w} height="24" rx="7" className="pa b" /><text className="ti ch" fontSize="13" textLength={f.w - 17} lengthAdjust="spacingAndGlyphs">{f.t}</text></A></En>)}
      <En x={566} y={alto + 78}><Trazo d="M0 6l7 7L20 0" c="liok" r={1.3} dur={0.25} /><Trazo d="M12 11l3 3L28 0" c="liok" r={1.5} dur={0.25} /></En>
      {guardado > 0 && <g key={guardado}><A c="vuela" style={{ "--dx": "-420px", "--dy": "70px" }}><path d="M596 30l-74 26 27 10 9 28z" className="c3 b" /></A></g>}
    </Escena>
  );
}

const Globo = ({ on, x, y, t, izq, r }) => (
  <En x={x} y={y} escala={on ? 1.14 : 0.78} style={{ opacity: on ? 1 : 0.55 }}>
    <A c="sale" r={r}><path d={izq ? "M-66 -44H66a18 18 0 0 1 18 18V22a18 18 0 0 1-18 18H-34l-26 26V40h-6a18 18 0 0 1-18-18V-26a18 18 0 0 1 18-18z" : "M-66 -44H66a18 18 0 0 1 18 18V22a18 18 0 0 1-18 18h-6v26L34 40H-66a18 18 0 0 1-18-18V-26a18 18 0 0 1 18-18z"} className={`${on ? "c1" : "pa"} b`} /><text y="-1" className={on ? "t1" : "ti"} fontSize="40">{t}</text></A>
  </En>
);

export function EscenaIdioma({ idioma }) {
  const es = idioma !== "en";
  return (
    <Escena nombre="idioma">
      <g key={idioma}><A c="gira"><circle cx="320" cy="100" r="74" className="li" opacity=".5" /><ellipse cx="320" cy="100" rx="30" ry="74" className="li" opacity=".5" /><path d="M250 76h140M250 124h140" className="li" opacity=".5" /></A></g>
      <Globo on={es} x={196} y={92} t="Hola" izq r={0.15} /><Globo on={!es} x={446} y={92} t="Hello" r={0.3} />
    </Escena>
  );
}

const Pila = ({ x, alto, c, r }) => Array.from({ length: alto }, (_, i) => <En key={i} x={x} y={164 - i * 13}><A c="cae" r={r + i * 0.07}><path d="M-40 -6v10a40 11 0 0 0 80 0v-10z" className={`${c} b`} /><path d="M-40 -6v10a40 11 0 0 0 80 0v-10z" className="ti" opacity=".22" /><ellipse cy="-6" rx="40" ry="11" className={`${c} b`} /></A></En>);
export function EscenaMoneda({ simbolo = "Q", codigo = "" }) {
  const n = simbolo.length;
  return (
    <Escena nombre="moneda">
      <Pila x={96} alto={3} c="c2" r={0.1} /><Pila x={188} alto={6} c="c3" r={0.2} /><Pila x={452} alto={5} c="c4" r={0.3} /><Pila x={544} alto={2} c="c2" r={0.45} />
      <g key={codigo}><A c="moneda"><circle cx="320" cy="116" r="62" className="c1 b" /><circle cx="320" cy="116" r="50" className="li" style={{ stroke: "var(--p-e1-tinta, #fff)", opacity: 0.45, strokeWidth: 4 }} /><text x="320" y="119" className="t1" fontSize={n > 2 ? 34 : n > 1 ? 44 : 58}>{simbolo}</text></A></g>
    </Escena>
  );
}

/** Activa: la llave entra, gira y cae el sello. De prueba: un círculo por cada día que queda. */
export function EscenaLicencia({ estado = "no", dias = 0, de = 3 }) {
  const si = estado === "activa";
  return (
    <Escena nombre="licencia">
      <A c="sube"><rect x="120" y="32" width="330" height="136" rx="14" className="pa b" /><rect x="142" y="56" width="150" height="13" rx="6.500" className="ti" /><rect x="142" y="80" width="106" height="9" rx="4.500" className="ti" opacity=".2" /></A>
      {estado === "prueba"
        ? Array.from({ length: de }, (_, i) => <En key={i} x={164 + i * 50} y={128}><A c="sale" r={0.3 + i * 0.12}><circle r="19" className={i < dias ? "c3 b" : "ti"} opacity={i < dias ? 1 : 0.14} />{i < dias && <text className="ti" fontSize="18" y="1">{i + 1}</text>}</A></En>)
        : si && <En x={184} y={128}><A c="sello" r={0.95}><path d="M0-27l7 7 10-2 3 10 9 6-5 9 3 10-10 4-5 9-10-3-10 3-5-9-10-4 3-10-5-9 9-6 3-10 10 2z" transform="translate(-1.500 3)" className="c3 b" /><path d="M-9 2l7 7L10-6" className="li liti" /></A></En>}
      <A c="sale" r={0.2}><circle cx="390" cy="100" r="38" className="c1 b" /></A>
      <g className="e-an"><En x={390} y={100} giro={si ? 90 : 0}><circle r="9" cy="-6" className="ti" /><path d="M-5-4h10l4 22H-9z" className="ti" /></En></g>
      <En x={si ? 396 : 500} y={100} giro={si ? 90 : 0} style={{ transitionDuration: "1s" }}><A c={si ? "der" : "mece"} r={0.4}><path d="M0 0h54M8 0v13M21 0v10" className="li li2" strokeWidth="10" style={{ strokeWidth: 10 }} /><circle cx="74" r="19" className="li li2" style={{ strokeWidth: 10 }} /></A></En>
    </Escena>
  );
}

/** El candado: se cierra con la contraseña y se llena mientras se escribe. El celular se conecta si hay acceso. */
export function EscenaSeguridad({ clave = false, largo = 0, igual = false, celular = false }) {
  const cierra = clave || igual, n = Math.min(8, largo);
  return (
    <Escena nombre="seguridad">
      <path d="M206 116H262" className="li tenue" /><path d="M378 116H462" className={`li ${celular ? "" : "tenue"}`} strokeDasharray={celular ? undefined : "2 13"} />
      {celular && <path d="M378 116H462" pathLength="1" className="li li3 a-corre" style={{ "--v": 3, strokeWidth: 9 }} />}
      <A c="izq"><rect x="74" y="58" width="132" height="88" rx="10" className="ma b" /><rect x="83" y="67" width="114" height="70" rx="4" className="pa" /><rect x="93" y="77" width="44" height="22" rx="4" className="c2" /><rect x="143" y="77" width="44" height="50" rx="4" className="c4" /><rect x="93" y="105" width="44" height="22" rx="4" className="c3" /><path d="M118 146h44l8 18h-60z" className="ma" /></A>
      <A c="der"><g opacity={celular ? 1 : 0.45}><rect x="462" y="44" width="72" height="124" rx="14" className="ma b" /><rect x="469" y="54" width="58" height="104" rx="7" className="pa" /><rect x="476" y="64" width="44" height="26" rx="4" className="c1" /><rect x="476" y="96" width="44" height="9" rx="4" className="ti" opacity=".2" /><rect x="476" y="111" width="30" height="9" rx="4" className="ti" opacity=".2" /></g></A>
      {celular && <g>{[0, 0.35].map((r) => <circle key={r} cx="498" cy="106" r="64" className="li li3 a-onda" style={{ "--r": `${r}s` }} />)}</g>}
      <A c="cae" r={0.1}>
        <En x={320} y={cierra ? 0 : -20} giro={0}><path d="M-33 92V58a33 33 0 0 1 66 0v34" className="li" style={{ strokeWidth: 14 }} /></En>
        <rect x="262" y="82" width="116" height="90" rx="16" className="c1 b" />
        {n ? Array.from({ length: n }, (_, i) => <En key={i} x={320 + ((i % 4) - (Math.min(4, n - Math.floor(i / 4) * 4) - 1) / 2) * 22} y={n > 4 ? 117 + Math.floor(i / 4) * 22 : 128}><A c="sale"><circle r="7.500" className="t1" /></A></En>)
          : <><circle cx="320" cy="120" r="11" className="t1" /><path d="M315 124h10l4 24h-18z" className="t1" /></>}
      </A>
    </Escena>
  );
}

/** La campana llama a cada sitio por donde avisa. */
export function EscenaRecordatorios({ on = false, canales = {} }) {
  const v = [["pc", Monitor], ["telegram", Send], ["ntfy", Smartphone], ["email", Mail]];
  return (
    <Escena nombre="recordatorios">
      <path d="M186 100H590" className="li tenue" />
      {on && <path d="M186 100H590" pathLength="1" className="li li3 a-corre" style={{ "--v": 3, "--r": ".5s", strokeWidth: 9 }} />}
      {on && [0, 0.3].map((r) => <circle key={r} cx="126" cy="96" r="64" className="li li1 a-onda" style={{ "--r": `${r}s` }} />)}
      <g key={String(on)} opacity={on ? 1 : 0.45}><A c={on ? "mece" : "sale"}><path d="M126 34a12 12 0 0 1 12 12v3c22 6 34 23 34 46v28l12 16H68l12-16V95c0-23 12-40 34-46v-3a12 12 0 0 1 12-12z" className="c1 b" /><path d="M110 147a16 16 0 0 0 32 0z" className="c3 b" /></A></g>
      {v.map(([k, Icono], i) => { const si = on && canales[k]; return (
        <En key={k} x={276 + i * 92} y={100} escala={si ? 1 : 0.74}><A c="sale" r={0.2 + i * 0.1}>
          <rect x="-34" y="-34" width="68" height="68" rx="16" className="pa b" opacity={si ? 1 : 0.5} /><Icono x={-18} y={-18} size={36} strokeWidth={2.1} style={{ color: "var(--ti)", opacity: si ? 1 : 0.45 }} />
          {si && <A c="sello" r={0.8 + i * 0.15}><circle cx="30" cy="-30" r="13" className="ok b" /><path d="M24-30l4 4 8-8" className="li lipa" style={{ strokeWidth: 3.500 }} /></A>}
        </A></En>); })}
    </Escena>
  );
}

/** El pulso de la app: sereno si todo va bien, con un pico por cada incidencia. */
export function EscenaIncidencias({ n = 0 }) {
  const late = (x) => `h26l7-12 8 12h14l9-52 13 86 10-34h${x}`, salto = "h12l9-58 12 96 11-74 10 36h14";
  const d = n ? `M-10 100h40${salto.repeat(Math.min(5, n))}H470` : `M-10 100h30${late(34)}${late(34)}${late(60)}H470`;
  return (
    <Escena nombre="incidencias">
      <path d="M-200 100H470" className="li tenue" />
      <g key={n}><Trazo d={d} dur={1.5} c={n ? "li2" : "liok"} style={{ "--d": "1.5s", strokeWidth: 7 }} />
        <En x={540} y={100}><A c="sello" r={1.25}><circle r="50" className={`${n ? "c2" : "ok"} b`} />{n ? <text className="ti" fontSize="46" y="2">{n > 99 ? "99+" : n}</text> : <path d="M-21 2l14 14L22-15" className="li lipa" style={{ strokeWidth: 10 }} />}</A></En></g>
    </Escena>
  );
}

/** Para cualquier otra opción: su icono se dibuja y saltan piezas alrededor. */
export function EscenaIcono({ Icono }) {
  const p = [[178, 62, "c2", 0], [462, 58, "c3", 1], [204, 146, "c4", 1], [444, 148, "c2", 2], [112, 108, "c3", 2], [530, 106, "c4", 0]];
  return (
    <Escena nombre="icono" baja>
      {p.map(([x, y, c, f], i) => <En key={i} x={x} y={y}><A c="vuela" r={0.15 + i * 0.06} style={{ "--dx": `${320 - x}px`, "--dy": `${100 - y}px` }}>{f === 0 ? <circle r="17" className={`${c} b`} /> : f === 1 ? <rect x="-16" y="-16" width="32" height="32" rx="5" className={`${c} b`} /> : <path d="M0-19L19 15H-19z" className={`${c} b`} />}</A></En>)}
      <A c="sale"><circle cx="320" cy="100" r="66" className="c1 b" /></A>
      <Icono x={285} y={65} size={70} strokeWidth={2} className="e-dibuja" style={{ color: "var(--p-e1-tinta, #fff)" }} />
    </Escena>
  );
}

/** Claro u oscuro: el cielo gira del sol a la luna; la ventana cambia con el modo, el texto y las animaciones. */
export function EscenaModo({ oscuro = false, texto = "normal", anima = true, logo = "" }) {
  const e = { compact: 0.78, normal: 1, large: 1.26 }[texto] || 1, f = oscuro ? "ti" : "pa", l = oscuro ? "pa" : "ti";
  return (
    <Escena nombre="modo">
      <defs><clipPath id="esc-cielo"><path d="M56 158V104a92 92 0 0 1 184 0v54z" /></clipPath></defs>
      <g clipPath="url(#esc-cielo)">
        <rect x="50" y="10" width="200" height="150" className={oscuro ? "ma" : "sol"} opacity={oscuro ? 0.55 : 0.32} />
        <En x={148} y={176} giro={oscuro ? 180 : 0} style={{ transitionDuration: "1.1s" }}>
          <circle cy="-92" r="30" className="sol" /><g className="e-rayos">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-38v-10" className="li lisol" style={{ transform: `translateY(-92px) rotate(${i * 45}deg)`, transformBox: "view-box", transformOrigin: "0 0" }} />)}</g>
          <g transform="rotate(180)"><circle cy="-92" r="29" className="pa" /><circle cx="13" cy="-101" r="24" className="ma" opacity=".9" /></g>
        </En>
        {oscuro && [[84, 60], [118, 34], [196, 48], [218, 92], [92, 104]].map(([x, y], i) => <A key={x} c="sale" r={0.5 + i * 0.09}><circle cx={x} cy={y} r={i % 2 ? 3 : 4.5} className="pa" /></A>)}
      </g>
      <path d="M36 158h224" className="li" />
      <A c="der"><rect x="306" y="26" width="284" height="148" rx="13" className="ma b" /><rect x="314" y="34" width="268" height="132" rx="7" className={f} />
        {logo ? <image href={logo} x="326" y="44" width="36" height="36" preserveAspectRatio="xMidYMid meet" /> : <rect x="326" y="46" width="34" height="34" rx="8" className="c1" />}
        {[0, 1, 2].map((i) => <rect key={i} x="326" y={92 + i * 21} width="34" height="12" rx="6" className={i ? l : "c1"} opacity={i ? 0.25 : 1} />)}
        <En x={384} y={64} escala={e}><text className={`${l} iz`} fontSize="38">Aa</text></En>
        {[0, 1].map((i) => <rect key={i} x="384" y={96 + i * 18} width={[128, 92][i]} height="9" rx="4.500" className={l} opacity=".25" />)}<rect x="384" y="134" width="76" height="22" rx="6" className="c1" />
        {anima ? <g key="si"><A c="moneda" r={0.5}><circle cx="548" cy="142" r="14" className="c2 b" /></A></g> : <g key="no"><A c="sello"><circle cx="548" cy="142" r="17" className="c2 b" /><path d="M543 135v14M553 135v14" className="li liti" /></A></g>}
      </A>
    </Escena>
  );
}
