// El lente visto de frente. Son cuatro capas: el cuerpo, el anillo grabado (lo único que gira), el vidrio
// con el diafragma y los reflejos con la marca roja. motor.js las mueve; aquí se dibujan y se leen los gestos.
import { memo, useLayoutEffect, useRef, useState } from "react";
import { crearMotor, normal } from "./motor";

const VISTA = "-620 -620 1240 1240", GRADOS = 180 / Math.PI;
const CUERPO = (
  <>
    <defs><linearGradient id="lente-aro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" className="lente-aro1" /><stop offset=".45" className="lente-aro2" /><stop offset="1" className="lente-aro3" /></linearGradient></defs>
    <circle r="612" fill="url(#lente-aro)" /><circle r="600" fill="#20272d" /><circle r="566" fill="#262e35" />
    <circle r="430" fill="url(#lente-aro)" /><circle r="418" className="lente-escala" />
    {Array.from({ length: 11 }, (_, i) => (
      <g key={i} transform={`rotate(${180 + (i - 5) * 11})`} className="lente-raya"><rect x={i % 5 ? 406 : 400} y="-1.5" width={i % 5 ? 10 : 16} height="3" />{i % 5 === 0 && <text transform="translate(373 0) rotate(180)" fontSize="16.5" fontWeight="600">{i * 10}%</text>}</g>
    ))}
    <circle r="352" fill="#11161a" /><circle r="330" fill="#1c242b" />
  </>
);
const ESTRIAS = Array.from({ length: 180 }, (_, i) => <rect key={i} x="572" y="-3.6" width="26" height="7.2" rx="2" fill="#11161a" transform={`rotate(${i * 2})`} />);
const REFLEJO = (
  <>
    <defs><radialGradient id="lente-brillo" cx="34%" cy="26%" r="62%"><stop offset="0" stopColor="#bfe9ff" stopOpacity=".5" /><stop offset=".35" stopColor="#6fd0b4" stopOpacity=".16" /><stop offset=".75" stopColor="#b06cd8" stopOpacity=".1" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
    <circle r="318" fill="url(#lente-brillo)" /><circle r="318" fill="none" stroke="#0c1013" strokeWidth="7" />
    <path d="M-559 0l-34 -17v34z" fill="#d9281e" /><rect x="-452" y="-3" width="22" height="6" fill="#d9281e" />
    <circle r="609" fill="none" className="lente-foco" />
  </>
);

const Marca = memo(function Marca({ ang, texto, tam, tono, tenue, rotulo, corte, puntos, hoy, titulo, es }) {
  return (
    <g transform={`rotate(${ang})`} className={`lente-marca lente-${tono}`} data-tenue={tenue || undefined} data-es={es || undefined}>
      {titulo && <title>{titulo}</title>}
      <rect x={hoy ? 540 : 548} y={hoy ? -3 : -1.5} width={hoy ? 24 : 16} height={hoy ? 6 : 3} className={hoy ? "lente-hoy" : ""} />
      <text transform="translate(498 0) rotate(180)" fontSize={tam}>{texto}</text>
      {corte && <rect x="434" y="-1" width="130" height="2" transform={`rotate(${-corte})`} className="lente-corte" />}
      {rotulo && <text transform={corte > 6 ? "rotate(-11.5) translate(498 0) rotate(180)" : "translate(530 0) rotate(180)"} fontSize={corte > 6 ? 26 : 16} className="lente-rotulo">{rotulo}</text>}
      {Array.from({ length: puntos || 0 }, (_, i) => <circle key={i} cx="460" cy={(i - (puntos - 1) / 2) * 11} r="3.4" />)}
    </g>
  );
});

export default memo(function Objetivo({ tipo, paso, n, min, max, marca, foco, apertura, semilla, color, clave, cambia, animar, entra, blanco, alMover, alVer, nombre, valor, valorTexto, rango }) {
  const raiz = useRef(null), anillo = useRef(null), marcas = useRef(null), aguja = useRef(null), lienzo = useRef(null), motor = useRef(null), gesto = useRef(null), avisos = useRef({}), puesto = useRef("");
  const [centro, setCentro] = useState(n);
  avisos.current = { alMover, alVer };

  useLayoutEffect(() => {
    const m = crearMotor({ anillo: anillo.current, marcas: marcas.current, aguja: aguja.current, lienzo: lienzo.current, blanco, alCentro: setCentro, alFoco: (k) => avisos.current.alMover(k), alVer: () => avisos.current.alVer() });
    motor.current = m;
    const ro = new ResizeObserver(m.mide); ro.observe(lienzo.current);
    let suma = 0;                                                   // el panel táctil manda muchos avances chiquitos
    const rueda = (e) => {
      if (e.ctrlKey || gesto.current) return;
      e.preventDefault(); suma += e.deltaY;
      if (Math.abs(suma) < 50) return;
      const k = m.vecino(suma > 0 ? -1 : 1); suma = 0; m.irA(k); avisos.current.alMover(k);
    };
    const el = raiz.current; el.addEventListener("wheel", rueda, { passive: false });
    return () => { ro.disconnect(); el.removeEventListener("wheel", rueda); m.destruye(); gesto.current = null; puesto.current = ""; };
  }, [blanco]);
  useLayoutEffect(() => {
    const m = motor.current, otro = puesto.current !== tipo;
    m.ajusta({ paso, min, max, acopla: tipo !== "equipo", animar });
    if (otro) { m.coloca(n, puesto.current ? 36 / paso : 0); puesto.current = tipo; } else m.irA(n);
  }, [tipo, paso, n, min, max, animar, blanco]);
  useLayoutEffect(() => { motor.current.escena(semilla, color); }, [semilla, color, blanco]);
  useLayoutEffect(() => { motor.current.abre(apertura); }, [apertura, blanco]);
  useLayoutEffect(() => { motor.current.cambiando(cambia); motor.current.pide(clave); }, [cambia, clave, blanco]);

  const baja = (e) => {
    if (e.button) return;
    const r = raiz.current.getBoundingClientRect();
    gesto.current = { cx: r.left + r.width / 2, cy: r.top + r.height / 2, u: r.width / 1240, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, v: 0, movio: false };
    raiz.current.setPointerCapture(e.pointerId); motor.current.agarra();
  };
  const mueve = (e) => {
    const g = gesto.current;
    if (!g || (!g.movio && Math.hypot(e.clientX - g.x0, e.clientY - g.y0) < 4)) return;
    if (!g.movio) { g.movio = true; raiz.current.dataset.gira = "1"; }
    const rx = e.clientX - g.cx, ry = e.clientY - g.cy, radio = Math.hypot(rx, ry) || 1;
    // sobre el anillo sigue al puntero; cerca del centro el ángulo se dispara, así que cuenta lo recorrido
    const d = radio > 300 * g.u ? normal((Math.atan2(ry, rx) - Math.atan2(g.y - g.cy, g.x - g.cx)) * GRADOS) : ((e.clientY - g.y) * rx - (e.clientX - g.x) * ry) / radio / (420 * g.u) * GRADOS;
    const dn = -d / paso, dt = Math.max(1, e.timeStamp - g.t) / 1000;
    g.v = g.v * 0.4 + (dn / dt) * 0.6; g.x = e.clientX; g.y = e.clientY; g.t = e.timeStamp;
    motor.current.mueve(dn);
  };
  const sube = (e) => {
    const g = gesto.current; if (!g) return;
    gesto.current = null; delete raiz.current.dataset.gira;
    const rx = e.clientX - g.cx, ry = e.clientY - g.cy, radio = Math.hypot(rx, ry) / g.u, m = motor.current;
    if (g.movio || e.type !== "pointerup" || radio < 425) { m.suelta(g.movio && e.timeStamp - g.t < 80 ? g.v : 0); return; }
    const k = m.en(Math.atan2(ry, rx) * GRADOS); m.suelta(); m.irA(k); alMover(k);
  };

  const huecos = Math.round(360 / paso), mitad = Math.floor(huecos / 2);
  return (
    <div className="lente-objetivo" ref={raiz} data-entra={entra || undefined} data-testid="lente-anillo" role="slider" tabIndex={0} aria-label={nombre} aria-valuenow={valor} aria-valuemin={rango[0]} aria-valuemax={rango[1]} aria-valuetext={valorTexto}
      onPointerDown={baja} onPointerMove={mueve} onPointerUp={sube} onPointerCancel={sube}>
      <svg viewBox={VISTA} aria-hidden="true">{CUERPO}<path ref={aguja} d="M418 0l-20 -9v18z" fill="#d9281e" /></svg>
      <svg viewBox={VISTA} aria-hidden="true" ref={anillo}>
        {ESTRIAS}
        <g ref={marcas}>{Array.from({ length: huecos }, (_, i) => { const k = centro - mitad + ((((i - centro + mitad) % huecos) + huecos) % huecos), m = marca(k); return m && <Marca key={i} ang={(180 + k * paso) % 360} es={k === foco} {...m} />; })}</g>
      </svg>
      <canvas ref={lienzo} />
      <svg viewBox={VISTA} aria-hidden="true">{REFLEJO}</svg>
    </div>
  );
});
