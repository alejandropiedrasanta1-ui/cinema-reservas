"""Prepara la carpeta «ia» que viaja dentro de los instaladores (Windows y Mac): así quitar el fondo de una
imagen funciona sin internet desde el primer día.

    python preparar_ia.py <carpeta de salida>        (necesita: pip install onnx numpy)

Baja una sola vez, desde su sitio oficial y comprobando su huella:
  - ISNet «general use» (Xuebin Qin y otros, Apache 2.0), el modelo que separa la figura del fondo.
  - ONNX Runtime Web (Microsoft, MIT), que lo hace trabajar en la tarjeta gráfica o en el procesador.
Y deja el modelo a la mitad de tamaño: los pesos se guardan con 16 bits y se abren a 32 al cargarlo, por eso
sirve en cualquier gráfica. También quita las salidas que no se usan (menos cálculo).
"""
import base64
import hashlib
import json
import shutil
import sys
import tarfile
import time
import urllib.request
from pathlib import Path

ORT = "1.31.1"
MODELO = ("isnet-general-use.onnx", "https://github.com/danielgatis/rembg/releases/download/v0.0.0/isnet-general-use.onnx",
          "sha256", "60920e99c45464f2ba57bee2ad08c919a52bbf852739e96947fbb4358c0d964a")
MOTOR = (f"onnxruntime-web-{ORT}.tgz", f"https://registry.npmjs.org/onnxruntime-web/-/onnxruntime-web-{ORT}.tgz",
         "sha512", base64.b64decode("5GeH+bWQ+HxM10z7erGlsWqryrwMbSvm/1tkIsKTT48g0fI19VXVVC435t4t7VsPdSQeS7NmuZPXrQ73k82URw==").hex())
ARCHIVOS = ("ort.webgpu.min.mjs", "ort-wasm-simd-threaded.asyncify.mjs", "ort-wasm-simd-threaded.asyncify.wasm")
AQUI = Path(__file__).resolve().parent


def bajar(nombre, url, tipo, huella) -> Path:
    p = AQUI / "_descargas" / nombre
    p.parent.mkdir(exist_ok=True)
    for intento in range(4):
        if p.exists() and hashlib.new(tipo, p.read_bytes()).hexdigest() == huella:
            return p
        print("  bajando", nombre)
        try:
            with urllib.request.urlopen(url, timeout=60) as r, open(p, "wb") as f:
                shutil.copyfileobj(r, f, 1 << 20)
        except OSError as e:
            print("  ", e); time.sleep(3 * (intento + 1))
    raise SystemExit(f"No se pudo bajar {nombre}, o su huella no coincide")


def aligerar(origen: Path, destino: Path) -> None:
    import numpy as np
    import onnx
    from onnx import TensorProto, helper, numpy_helper
    m = onnx.load(str(origen))
    g = m.graph
    # solo la primera salida (la máscara final) y lo que hace falta para calcularla
    salida = g.output[0].name
    hacen = {o: n for n in g.node for o in n.output}
    faltan, usados, nodos = [salida], set(), set()
    while faltan:
        x = faltan.pop()
        usados.add(x)
        n = hacen.get(x)
        if n is not None and id(n) not in nodos:
            nodos.add(id(n))
            faltan += [i for i in n.input if i]
    quedan = [n for n in g.node if id(n) in nodos]
    pesos, abrir = [], []
    for t in g.initializer:
        if t.name not in usados:
            continue
        a = numpy_helper.to_array(t)
        if a.dtype == np.float32 and a.size >= 256 and np.abs(a).max() < 65000:
            pesos.append(numpy_helper.from_array(a.astype(np.float16), t.name + "_16"))
            abrir.append(helper.make_node("Cast", [t.name + "_16"], [t.name], name="abre_" + t.name, to=TensorProto.FLOAT))
        else:
            pesos.append(t)
    entradas = [i for i in g.input if i.name not in {t.name for t in g.initializer}]
    nuevo = helper.make_graph(abrir + quedan, "isnet", entradas, [g.output[0]], pesos)
    r = helper.make_model(nuevo, opset_imports=m.opset_import, ir_version=min(m.ir_version, 10), producer_name="cinema-reservas")
    onnx.checker.check_model(r)
    destino.write_bytes(r.SerializeToString(deterministic=True))


def main() -> None:
    fuera = Path(sys.argv[1]).resolve()
    ficha = fuera / "ia.json"
    receta = hashlib.sha256(Path(__file__).read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:12]
    if ficha.exists():
        d = json.loads(ficha.read_text(encoding="utf-8"))
        if d.get("receta") == receta and all(hashlib.sha256((fuera / n).read_bytes()).hexdigest() == h for n, h in d["archivos"].items() if (fuera / n).exists()) \
                and all((fuera / n).exists() for n in d["archivos"]):
            print("IA lista:", d["version"])
            return
    shutil.rmtree(fuera, ignore_errors=True)
    fuera.mkdir(parents=True)
    aligerar(bajar(*MODELO), fuera / "isnet.onnx")
    with tarfile.open(bajar(*MOTOR)) as t:
        for n in ARCHIVOS:
            (fuera / n).write_bytes(t.extractfile("package/dist/" + n).read())
    shutil.copy2(AQUI / "LICENCIAS.txt", fuera / "LICENCIAS.txt")
    huellas = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(fuera.iterdir())}
    version = hashlib.sha256(json.dumps(huellas, sort_keys=True).encode()).hexdigest()[:10]
    ficha.write_text(json.dumps({"version": version, "receta": receta, "ort": ORT, "archivos": huellas}, indent=1), encoding="utf-8")
    print("IA preparada: %s, %.0f MB" % (version, sum(p.stat().st_size for p in fuera.iterdir()) / 1e6))


if __name__ == "__main__":
    main()
