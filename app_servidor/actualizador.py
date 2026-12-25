"""Descarga de versiones nuevas de la app instalada (Windows y Mac).

  - Actualización ligera (Windows): solo el programa (~2 MB). Sirve si el «motor» instalado
    (Python, librerías y lanzador) es el mismo con el que se fabricó: ver motor.txt.
  - Instalador completo: cuando cambió el motor, o si la ligera no está publicada.

La descarga corre en segundo plano, se puede cancelar, sigue donde se quedó si se corta el
internet y nunca se da por buena sin comprobar tamaño y huella SHA-256.
"""
from __future__ import annotations

import errno
import hashlib
import json
import shutil
import ssl
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

def _carpeta_descargas() -> Path:
    """En Windows, dentro de la carpeta donde se instaló la app: nada queda fuera de ella."""
    try:
        import ssl_bootstrap
        base = ssl_bootstrap.carpeta_base()
        if sys.platform == "win32" and (base / "CinemaProductions.exe").exists():
            return base / "_descargas"
    except Exception:
        pass
    return Path(tempfile.gettempdir()) / "CinemaReservasUpdate"


CARPETA = _carpeta_descargas()
AGENTE = {"User-Agent": "cinema-reservas"}
ESPERAS = (2, 4, 8, 15, 30, 30)          # s entre reintentos seguidos sin avanzar
_candado = threading.Lock()
_cancelar = threading.Event()
_hilo: threading.Thread | None = None
_INICIAL = {"active": False, "stage": "idle", "downloaded": 0, "total": 0, "percent": 0, "name": "",
            "error": None, "version": "", "kind": "", "speed": 0, "eta": None, "message": ""}
_estado = dict(_INICIAL)


class Cancelada(Exception):
    pass


def estado() -> dict:
    with _candado:
        return dict(_estado)


def _poner(**cambios) -> None:
    with _candado:
        _estado.update(cambios)
        total, hecho = _estado["total"], _estado["downloaded"]
        listo = _estado["stage"] in ("ready", "installing", "done")
        _estado["percent"] = 100 if listo else int(hecho * 100 / total) if total else 0
        _estado["active"] = _estado["stage"] in ("starting", "downloading", "installing")


def contexto_ssl() -> ssl.SSLContext:
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        return ssl.create_default_context()


def motor(raiz: Path) -> str:
    """Identificador del motor instalado ("" en versiones sin actualización ligera)."""
    try:
        return (raiz / "motor.txt").read_text(encoding="utf-8").strip()
    except OSError:
        return ""


def nombre_ligera(version: str, id_motor: str) -> str:
    return f"CinemaReservas-{version}-app-{id_motor}.zip"


def huella(archivo: Path) -> str:
    with open(archivo, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


# ── archivos ya descargados ──────────────────────────────────────
def _sello(archivo: Path) -> Path:
    return archivo.with_name(archivo.name + ".ok")


def ya_descargada(rel: dict) -> Path | None:
    """El instalador de esa versión si ya se bajó y se comprobó antes."""
    archivo = CARPETA / rel.get("name", "?")
    try:
        sello = json.loads(_sello(archivo).read_text(encoding="utf-8"))
        if archivo.stat().st_size == sello["size"] and rel.get("sha256", "") in ("", sello["sha256"]):
            return archivo
    except (OSError, ValueError, KeyError):
        pass
    return None


def limpiar(conservar: str = "") -> None:
    """Borra descargas de otras versiones (antes se acumulaban ~140 MB por actualización)."""
    if not CARPETA.is_dir():
        return
    for f in CARPETA.glob("CinemaReservas-*"):
        if not conservar or not f.name.startswith(conservar):
            try:
                f.unlink()
            except OSError:
                pass                                     # en uso: se borrará la próxima vez


# ── descarga ─────────────────────────────────────────────────────
def _comprobar(archivo: Path, rel: dict) -> None:
    tam = archivo.stat().st_size
    if rel.get("size") and tam != rel["size"]:
        raise ValueError("la descarga llegó incompleta")
    h = huella(archivo)
    if rel.get("sha256"):
        if h != rel["sha256"]:
            raise ValueError("la descarga llegó dañada (no coincide su huella)")
    elif rel.get("kind") == "light":                     # la ligera reemplaza el programa: exige huella
        raise ValueError("no se pudo comprobar la descarga")
    with open(archivo, "rb") as f:
        inicio = f.read(2)
    if archivo.suffix == ".exe" and (inicio != b"MZ" or tam < 5_000_000):
        raise ValueError("el archivo descargado no es un instalador válido")
    if archivo.suffix == ".zip" and inicio != b"PK":
        raise ValueError("el archivo descargado no es una actualización válida")
    _sello(archivo).write_text(json.dumps({"size": tam, "sha256": h}), encoding="utf-8")


def _tramo(rel: dict, parte: Path, ctx: ssl.SSLContext) -> bool:
    """Baja desde donde quedó «parte». True si terminó; False si se cortó a medias."""
    desde = parte.stat().st_size if parte.exists() else 0
    total = rel.get("size") or 0
    if total and desde > total:
        parte.unlink()
        desde = 0
    if total and desde == total:
        return True
    cab = {**AGENTE, **({"Range": f"bytes={desde}-"} if desde else {})}
    try:
        resp = urllib.request.urlopen(urllib.request.Request(rel["url"], headers=cab), timeout=30, context=ctx)
    except urllib.error.HTTPError as e:
        if e.code == 416:                                # lo guardado no encaja: empezar de cero
            parte.unlink(missing_ok=True)
            return False
        raise
    with resp:
        if resp.status != 206:                           # el servidor manda todo desde el principio
            desde = 0
        largo = int(resp.headers.get("Content-Length") or 0)
        total = total or (desde + largo if largo else 0)
        hecho, marca, marca_b, vel = desde, time.monotonic(), desde, 0.0
        _poner(stage="downloading", downloaded=hecho, total=total, message="")
        with open(parte, "ab" if desde else "wb") as f:
            while trozo := resp.read(1 << 18):
                if _cancelar.is_set():
                    raise Cancelada
                f.write(trozo)
                hecho += len(trozo)
                ahora = time.monotonic()
                if ahora - marca >= 0.5:
                    v = (hecho - marca_b) / (ahora - marca)
                    vel = v if not vel else vel * 0.7 + v * 0.3
                    marca, marca_b = ahora, hecho
                    _poner(downloaded=hecho, total=total, speed=int(vel),
                           eta=int((total - hecho) / vel) if vel and total else None)
    _poner(downloaded=hecho, total=total)
    return not total or hecho >= total


def _descargar(rel: dict) -> Path:
    if listo := ya_descargada(rel):
        return listo
    CARPETA.mkdir(parents=True, exist_ok=True)
    limpiar(conservar=rel["name"])
    destino, parte = CARPETA / rel["name"], CARPETA / (rel["name"] + ".part")
    falta = (rel.get("size") or 0) - (parte.stat().st_size if parte.exists() else 0)
    libre = shutil.disk_usage(CARPETA).free
    if falta > 0 and libre < falta + 50_000_000:
        raise ValueError("no hay espacio en el disco: libera al menos %d MB" % ((falta - libre) // 1_000_000 + 60))
    ctx, fallos, tope = contexto_ssl(), 0, 0
    while True:
        if _cancelar.is_set():
            raise Cancelada
        antes = parte.stat().st_size if parte.exists() else 0
        try:
            if _tramo(rel, parte, ctx):
                break
            motivo = "se cortó la conexión"
        except Cancelada:
            raise
        except urllib.error.HTTPError as e:
            if e.code in (401, 403, 404, 410):
                raise ValueError("esa versión no está disponible para descargar (%d)" % e.code) from e
            motivo = "el servidor respondió %d" % e.code
        except OSError as e:
            if e.errno == errno.ENOSPC:
                raise ValueError("se llenó el disco durante la descarga") from e
            motivo = "se cortó la conexión"
        except Exception:                                # p. ej. http.client.IncompleteRead
            motivo = "se cortó la conexión"
        ahora = parte.stat().st_size if parte.exists() else 0
        fallos = 0 if ahora > antes else fallos + 1
        tope += 1
        if fallos >= len(ESPERAS) or tope > 200:
            raise ValueError(motivo + ". Lo descargado se conserva: al reintentar sigue donde quedó")
        _poner(message="Se cortó la conexión. Reintentando…", speed=0, eta=None)
        if _cancelar.wait(ESPERAS[fallos] if fallos else 1):
            raise Cancelada
    _poner(message="Comprobando…", speed=0, eta=None)
    try:
        _comprobar(parte, rel)
    except ValueError:
        parte.unlink(missing_ok=True)
        _sello(parte).unlink(missing_ok=True)
        raise
    parte.replace(destino)
    _sello(parte).replace(_sello(destino))
    return destino


def _trabajo(rel: dict) -> None:
    try:
        _descargar(rel)
        _poner(stage="ready", downloaded=rel.get("size") or _estado["downloaded"], message="")
    except Cancelada:
        _poner(**{**_INICIAL})
    except Exception as e:
        _poner(stage="error", error=str(e) or e.__class__.__name__, message="", speed=0, eta=None)


def empezar(rel: dict) -> dict:
    """Empieza (o continúa) la descarga en segundo plano y vuelve enseguida."""
    global _hilo
    with _candado:
        if _hilo and _hilo.is_alive() and _estado["version"] == rel["version"]:
            return dict(_estado)
    if _hilo and _hilo.is_alive():
        cancelar()
    _cancelar.clear()
    _poner(**{**_INICIAL, "stage": "starting", "version": rel["version"], "kind": rel["kind"],
              "name": rel["name"], "total": rel.get("size") or 0})
    _hilo = threading.Thread(target=_trabajo, args=(dict(rel),), daemon=True)
    _hilo.start()
    return estado()


def cancelar() -> None:
    _cancelar.set()
    if _hilo:
        _hilo.join(5)


def esperar() -> dict:
    if _hilo:
        _hilo.join()
    return estado()


def marcar_lista(rel: dict) -> None:
    """Al abrir la app: si la versión nueva ya estaba descargada, ofrecer instalarla."""
    if estado()["stage"] in ("idle", "error") and ya_descargada(rel):
        _poner(**{**_INICIAL, "stage": "ready", "version": rel["version"], "kind": rel["kind"],
                  "name": rel["name"], "total": rel.get("size") or 0, "downloaded": rel.get("size") or 0})


# ── instalar (Windows) ───────────────────────────────────────────
def lanzar_windows(rel: dict, raiz_app: Path) -> None:
    """Abre lo que instala: el lanzador (ligera) o el instalador nuevo (completa). Corre
    aparte: sigue vivo cuando esta app se cierra."""
    archivo = ya_descargada(rel)
    if not archivo:
        raise ValueError("la versión nueva todavía no está descargada")
    if rel["kind"] == "light":
        cmd = [str(raiz_app.parent / "CinemaProductions.exe"), "--aplicar", str(archivo),
               json.loads(_sello(archivo).read_text(encoding="utf-8"))["sha256"], rel["version"]]
    else:
        cmd = [str(archivo), "--auto", "--carpeta", str(raiz_app.parent)]
    _poner(stage="installing")
    banderas = 0x00000008 | 0x00000200                   # DETACHED_PROCESS | NEW_PROCESS_GROUP
    try:                                                 # BREAKAWAY_FROM_JOB: no morir con la app
        subprocess.Popen(cmd, cwd=str(CARPETA), creationflags=banderas | 0x01000000)
    except OSError:
        subprocess.Popen(cmd, cwd=str(CARPETA), creationflags=banderas)


if __name__ == "__main__":                               # python actualizador.py <url> <sha256>: prueba a mano
    r = {"url": sys.argv[1], "sha256": sys.argv[2], "name": "CinemaReservas-prueba.zip", "version": "prueba",
         "kind": "light"}
    empezar(r)
    while estado()["active"]:
        print(estado())
        time.sleep(1)
    print(estado())
