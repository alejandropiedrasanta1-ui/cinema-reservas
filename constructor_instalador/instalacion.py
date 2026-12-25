"""Piezas comunes del instalador (setup_app.py) y del lanzador (launcher.py --aplicar):
cerrar la app con cuidado y cambiar archivos con vuelta atrás.

Regla: nada de lo instalado se toca hasta que lo nuevo está extraído y probado aparte. El
cambio son solo cambios de nombre (instantáneo) y, si algo falla, vuelve lo de antes.
"""
from __future__ import annotations

import ctypes
import hashlib
import json
import os
import shutil
import ssl
import subprocess
import time
import urllib.request
import winreg
import zipfile
from ctypes import wintypes
from pathlib import Path

NO_WINDOW = 0x08000000
PUERTO = 8001
UNINSTALL_KEY = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\CinemaReservas"
# datos y ajustes del cliente dentro de app\: nunca se reemplazan
DATOS = {"cinema_data.json", "ubicacion_datos.json", "backups", "uploads", ".env", "themes", "logs",
         "server_log.txt", "error_log.txt", ".db_override", "nube_sync.json", "nube_sync_estado.json"}
FALLO = "_cp_update_failed.flag"
REGISTRO = "_cp_update.log"

_k = ctypes.WinDLL("kernel32", use_last_error=True)
_u = ctypes.WinDLL("user32", use_last_error=True)
_psapi = ctypes.WinDLL("psapi", use_last_error=True)
_k.OpenProcess.restype = wintypes.HANDLE
_k.OpenProcess.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.DWORD)
_k.CloseHandle.argtypes = (wintypes.HANDLE,)
_k.TerminateProcess.argtypes = (wintypes.HANDLE, wintypes.UINT)
_k.CreateMutexW.restype = _k.OpenMutexW.restype = wintypes.HANDLE
_k.CreateMutexW.argtypes = (ctypes.c_void_p, wintypes.BOOL, wintypes.LPCWSTR)
_k.OpenMutexW.argtypes = (wintypes.DWORD, wintypes.BOOL, wintypes.LPCWSTR)
_k.QueryFullProcessImageNameW.argtypes = (wintypes.HANDLE, wintypes.DWORD, wintypes.LPWSTR,
                                          ctypes.POINTER(wintypes.DWORD))


# ── turno: una sola instalación o actualización a la vez ─────────
class Turno:
    """Mientras alguien lo tiene, abrir la app de nuevo no hace nada: si no, ese segundo arranque
    vería el cambio a medias y lo desharía. Windows lo suelta solo si el proceso muere."""

    def __init__(self, raiz: Path):
        clave = hashlib.sha256(str(raiz).rstrip("\\").lower().encode()).hexdigest()[:16]
        self.nombre, self._h = "Local\\CinemaReservasCambio-" + clave, None

    def tomar(self) -> bool:
        h = _k.CreateMutexW(None, False, self.nombre)
        if ctypes.get_last_error() == 183:               # ERROR_ALREADY_EXISTS: lo tiene otro
            if h:
                _k.CloseHandle(h)
            return False
        self._h = h
        return True

    def soltar(self) -> None:
        if self._h:
            _k.CloseHandle(self._h)
            self._h = None

    def ocupado(self) -> bool:
        h = _k.OpenMutexW(0x00100000, False, self.nombre)     # SYNCHRONIZE
        if h:
            _k.CloseHandle(h)
        return bool(h)


# ── la carpeta del programa ──────────────────────────────────────
EXE = "CinemaProductions.exe"
NOMBRE = "Cinema Reservas"
# todo lo que la app pone en su carpeta: es lo único que se mueve o se borra. Si alguien guarda ahí
# otra cosa, no se toca
DATOS_FUERA_DE_APP = ("ventana.json", "webview", "ssl", "herramientas")
PROPIOS = ("app", "python", "ia", "_lanzador", EXE, "icono.ico", "version.txt", "instalador.log", "temp", "_descargas",
           "_nuevo", "_anterior", *DATOS_FUERA_DE_APP)


def carpeta_de_siempre() -> Path:
    return Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "CinemaProductions"


def es_nuestra(p: Path) -> bool:
    """¿Tiene Cinema Reservas instalada, o las reservas que quedaron al desinstalar conservando los datos?"""
    return (p / EXE).exists() or (p / "app" / "cinema_data.json").exists()


def vaciar(raiz: Path, espera: float = 0) -> list[str]:
    """Quita de la carpeta lo que puso la app (y la carpeta, si queda vacía). Devuelve lo que no se pudo.
    espera: segundos que insiste con lo que sigue ocupado (el navegador de la ventana tarda en soltar sus archivos)."""
    limite = time.monotonic() + espera
    while True:
        for n in PROPIOS:
            p = raiz / n
            try:
                if p.is_dir():
                    shutil.rmtree(p, ignore_errors=True)
                else:
                    p.unlink(missing_ok=True)
            except OSError:
                pass
        if time.monotonic() >= limite or not any((raiz / n).exists() for n in PROPIOS):
            break
        time.sleep(0.5)
    try:
        raiz.rmdir()
    except OSError:
        pass
    return [n for n in PROPIOS if (raiz / n).exists()]


# ── procesos de la app ───────────────────────────────────────────
def procesos_en(carpeta: Path) -> dict[int, str]:
    """{pid: ruta} de lo que corre desde esa carpeta (menos este proceso y el instalador que la
    propia app descargó en _descargas\\: es quien está pidiendo cerrarla)."""
    raiz = str(carpeta).rstrip("\\").lower() + "\\"
    descargas = raiz + "_descargas\\"
    ids = (wintypes.DWORD * 8192)()
    usados = wintypes.DWORD()
    _psapi.EnumProcesses(ctypes.byref(ids), ctypes.sizeof(ids), ctypes.byref(usados))
    fuera = {}
    for pid in ids[: usados.value // ctypes.sizeof(wintypes.DWORD)]:
        if pid in (0, os.getpid()):
            continue
        h = _k.OpenProcess(0x1000, False, pid)           # PROCESS_QUERY_LIMITED_INFORMATION
        if not h:
            continue
        ruta, largo = ctypes.create_unicode_buffer(1024), wintypes.DWORD(1024)
        if _k.QueryFullProcessImageNameW(h, 0, ruta, ctypes.byref(largo)) and ruta.value.lower().startswith(raiz) \
                and not ruta.value.lower().startswith(descargas):
            fuera[pid] = ruta.value
        _k.CloseHandle(h)
    return fuera


def _cerrar_ventanas(pids) -> None:
    """Pide a sus ventanas que se cierren, como al pulsar la X (guardan su tamaño y sus datos)."""
    tipo = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)

    def ver(hwnd, _):
        pid = wintypes.DWORD()
        _u.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        if pid.value in pids and _u.IsWindowVisible(hwnd):
            _u.PostMessageW(hwnd, 0x0010, 0, 0)          # WM_CLOSE
        return True
    _u.EnumWindows(tipo(ver), 0)


def _guardar_servidor() -> None:
    """El servidor deja todo en disco antes de cerrarse."""
    ctx = ssl._create_unverified_context()               # certificado propio de localhost
    for esquema in ("https", "http"):
        try:
            pet = urllib.request.Request(f"{esquema}://127.0.0.1:{PUERTO}/api/system/flush", data=b"", method="POST")
            urllib.request.urlopen(pet, timeout=4, context=ctx if esquema == "https" else None).read()
            return
        except Exception:
            continue


def cerrar_app(carpeta: Path, log=lambda s: None, espera: float = 12) -> bool:
    """Cierra la app que corre desde «carpeta»: primero por las buenas, después a la fuerza."""
    vivos = procesos_en(carpeta)
    if not vivos:
        return True
    log("Cerrando Cinema Reservas (guardando tus datos)…")
    if any(r.lower().endswith(("pythonw.exe", "python.exe")) for r in vivos.values()):
        _guardar_servidor()
    _cerrar_ventanas(vivos)
    limite = time.monotonic() + espera
    while (vivos := procesos_en(carpeta)) and time.monotonic() < limite:
        if not any(r.lower().endswith("cinemaproductions.exe") for r in vivos.values()):
            break                                        # solo queda el servidor, que ya guardó
        time.sleep(0.2)
    for pid in vivos:
        if h := _k.OpenProcess(0x0001, False, pid):      # PROCESS_TERMINATE
            _k.TerminateProcess(h, 0)
            _k.CloseHandle(h)
    limite = time.monotonic() + 6
    while procesos_en(carpeta) and time.monotonic() < limite:
        time.sleep(0.2)
    return not procesos_en(carpeta)


# ── cambio de archivos con vuelta atrás ──────────────────────────
def _insistir(accion, veces: int = 40):
    """Un antivirus o el indexador pueden tener el archivo abierto un momento."""
    for i in range(veces):
        try:
            return accion()
        except PermissionError:
            if i == veces - 1:
                raise
            time.sleep(0.25)


class Cambio:
    """Pone lo nuevo guardando lo anterior en _anterior\\. deshacer() lo devuelve todo."""

    def __init__(self, raiz: Path):
        self.raiz, self.viejo = raiz, raiz / "_anterior"
        self.diario = self.viejo / "cambio.json"
        self.hechos: list[list] = []                   # [ruta relativa, ¿había una versión anterior?]

    def recuperar(self) -> bool:
        """Si un cambio quedó a medias (se fue la luz), devuelve la versión anterior."""
        try:
            self.hechos = json.loads(self.diario.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            shutil.rmtree(self.viejo, ignore_errors=True)
            return False
        self.deshacer()
        return True

    def _anotar(self) -> None:
        self.viejo.mkdir(parents=True, exist_ok=True)
        self.diario.write_text(json.dumps(self.hechos), encoding="utf-8")

    def poner(self, nuevo: Path, relativo: str) -> None:
        destino, guardado = self.raiz / relativo, self.viejo / "archivos" / relativo
        self.hechos.append([relativo, destino.exists()])
        self._anotar()
        if destino.exists():
            guardado.parent.mkdir(parents=True, exist_ok=True)
            _insistir(lambda: os.replace(destino, guardado))
        destino.parent.mkdir(parents=True, exist_ok=True)
        _insistir(lambda: os.replace(nuevo, destino))

    def deshacer(self) -> None:
        for relativo, habia in reversed(self.hechos):
            destino, guardado = self.raiz / relativo, self.viejo / "archivos" / relativo
            if habia and not guardado.exists():
                continue                                 # lo anterior no llegó a moverse: sigue en su sitio
            if destino.exists():
                _insistir(lambda d=destino: shutil.rmtree(d) if d.is_dir() else d.unlink())
            if guardado.exists():
                _insistir(lambda d=destino, g=guardado: os.replace(g, d))
        self.hechos = []
        shutil.rmtree(self.viejo, ignore_errors=True)

    def confirmar(self) -> None:
        self.hechos = []
        self.diario.unlink(missing_ok=True)
        shutil.rmtree(self.viejo, ignore_errors=True)


def extraer(zip_: Path, destino: Path, avance=lambda f: None) -> list[str]:
    """Extrae comprobando que nada salga de la carpeta. Devuelve las entradas de primer nivel."""
    raiz = destino.resolve()
    with zipfile.ZipFile(zip_) as z:
        infos = z.infolist()
        total, hecho, dicho = sum(i.file_size for i in infos) or 1, 0, 0        # por tamaño: la IA son 90 MB en un solo archivo
        for info in infos:
            fuera = (raiz / info.filename).resolve()
            if not fuera.is_relative_to(raiz):
                raise ValueError("el paquete trae una ruta no permitida")
            if info.is_dir():
                fuera.mkdir(parents=True, exist_ok=True)
                continue
            fuera.parent.mkdir(parents=True, exist_ok=True)
            with z.open(info) as a, open(fuera, "wb") as b:
                while trozo := a.read(1 << 20):
                    b.write(trozo)
                    hecho += len(trozo)
                    if hecho - dicho > 2 << 20:
                        dicho = hecho
                        avance(hecho / total)
    avance(1)
    return sorted({i.filename.split("/", 1)[0] for i in infos})


def probar(python: Path, app: Path) -> str:
    """Carga la versión nueva sin tocar los datos. Devuelve el error ("" si está bien)."""
    codigo = ("import sys;sys.path.insert(0,sys.argv[1]);"
              "import fastapi,uvicorn,motor,pymongo,pydantic,httpx,openpyxl,certifi,cryptography,"
              "mongomock_motor,resend,pyzipper,multipart,dotenv,license_core,ssl_bootstrap,app;"
              "from pathlib import Path;"
              "assert Path(app.__file__).parent==Path(sys.argv[1]),app.__file__;"
              "assert len(app.app.openapi()['paths'])>100,'faltan funciones';"
              "assert (Path(sys.argv[1])/'build'/'index.html').exists(),'faltan las pantallas'")
    entorno = {**os.environ, "MONGO_URL": "embedded", "CP_NO_BROWSER": "1", "PYTHONDONTWRITEBYTECODE": "1"}
    try:
        r = subprocess.run([str(python), "-c", codigo, str(app)], cwd=str(app), capture_output=True, text=True,
                           encoding="utf-8", errors="ignore", timeout=120, env=entorno, creationflags=NO_WINDOW)
    except subprocess.TimeoutExpired:
        return "la versión nueva tardó demasiado en cargar"
    return "" if r.returncode == 0 else (r.stderr or r.stdout or "error %d" % r.returncode)[-800:]


def carpeta_datos(app: Path) -> Path:
    try:
        d = Path(json.loads((app / "ubicacion_datos.json").read_text(encoding="utf-8")).get("dir") or "")
        if d.is_absolute() and d.is_dir():
            return d
    except (OSError, ValueError):
        pass
    return app


def copia_de_datos(app: Path) -> str:
    """Copia de las reservas justo antes de actualizar (la app conserva las 5 últimas)."""
    datos = carpeta_datos(app) / "cinema_data.json"
    if not datos.exists() or datos.stat().st_size < 3:
        return ""
    copia = datos.with_name("cinema_data.copia-%s.json" % time.strftime("%Y%m%d-%H%M%S"))
    shutil.copy2(datos, copia)
    for vieja in sorted(datos.parent.glob("cinema_data.copia-*.json"))[:-5]:
        vieja.unlink(missing_ok=True)
    return copia.name


# ── cambiar de carpeta o de disco ────────────────────────────────
_CACHES = {"cache", "code cache", "gpucache", "gpupersistentcache", "dawngraphitecache", "dawnwebgpucache", "shadercache",
           "grshadercache", "graphitedawncache", "component_crx_cache", "crashpad"}


def _huella(p: Path) -> str:
    with open(p, "rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def _por_mudar(viejo: Path, programa: list[str]):
    """(archivo, ruta relativa, ¿imprescindible?) de lo que es del cliente. El programa se instala nuevo."""
    app = viejo / "app"
    for n in sorted(os.listdir(app)) if app.is_dir() else ():
        if n in DATOS or (n not in programa and n not in ("__pycache__", FALLO, REGISTRO) and not n.endswith((".py", ".pyc"))):
            yield from _archivos(app / n, "app/" + n, True)
    for n in DATOS_FUERA_DE_APP:
        yield from _archivos(viejo / n, n, n != "webview")          # la ventana web solo guarda preferencias


def _archivos(p: Path, relativo: str, imprescindible: bool):
    if p.is_file():
        yield p, relativo, imprescindible
    elif p.is_dir():
        for q in sorted(p.iterdir()):
            if q.name.lower() not in _CACHES or imprescindible:
                yield from _archivos(q, relativo + "/" + q.name, imprescindible)


def tamano_datos(viejo: Path) -> int:
    try:
        return sum(p.stat().st_size for p, _, _ in _por_mudar(viejo, []))
    except OSError:
        return 0


def mudar_datos(viejo: Path, nuevo: Path, programa: list[str], avance=lambda f: None) -> int:
    """Copia los datos del cliente y comprueba cada archivo. No borra nada: eso se hace al final, cuando
    lo nuevo ya está en su sitio. Si un archivo importante no queda idéntico, falla."""
    lista = list(_por_mudar(viejo, programa))
    for i, (de, relativo, imprescindible) in enumerate(lista):
        a = nuevo / relativo
        try:
            a.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(de, a)
            if imprescindible and _huella(a) != _huella(de):
                raise RuntimeError("No se pudo copiar bien «%s». No se cambió nada: tus datos siguen en %s." % (relativo, viejo))
        except OSError:
            if imprescindible:
                raise
        if i % 20 == 0:
            avance(i / (len(lista) or 1))
    # si los datos estaban en otra carpeta DENTRO de la vieja, la nota apunta a su nuevo sitio
    nota = nuevo / "app" / "ubicacion_datos.json"
    try:
        d = json.loads(nota.read_text(encoding="utf-8"))
        dentro = Path(d["dir"]).relative_to(viejo)
        if (viejo / dentro).is_dir() and not (nuevo / dentro).exists():
            shutil.copytree(viejo / dentro, nuevo / dentro)
        d["dir"] = str(nuevo / dentro)
        nota.write_text(json.dumps(d), encoding="utf-8")
    except (OSError, ValueError, KeyError, TypeError):
        pass                                             # no hay nota, o los datos están fuera: se quedan donde están
    return len(lista)


# ── resultado ────────────────────────────────────────────────────
def anotar_fallo(app: Path, motivo: str, registro: list[str]) -> None:
    """La app avisa al abrirse (UpdateFailureDialog) y muestra este registro."""
    try:
        (app / REGISTRO).write_text("\n".join(registro)[-20000:], encoding="utf-8")
        (app / FALLO).write_text(motivo, encoding="utf-8")
    except OSError:
        pass


def quitar_fallo(app: Path) -> None:
    for n in (FALLO, REGISTRO):
        (app / n).unlink(missing_ok=True)


def version_en_windows(version: str) -> None:
    """Pone la versión nueva en «Aplicaciones instaladas»."""
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY, 0, winreg.KEY_SET_VALUE) as k:
            winreg.SetValueEx(k, "DisplayVersion", 0, winreg.REG_SZ, version)
    except OSError:
        pass


def aplicar_ligera(raiz: Path, zip_: Path, sha: str, version: str, paso, registro: list[str]) -> Cambio:
    """Cambia solo el programa (app\\). paso(pct, texto). Devuelve el Cambio sin confirmar: quien
    llama lo confirma cuando la versión nueva ya respondió, o lo deshace."""
    app, prep = raiz / "app", raiz / "_nuevo"

    def log(s: str):
        registro.append(time.strftime("%H:%M:%S ") + s)
    cambio = Cambio(raiz)
    if cambio.recuperar():
        log("Se recuperó una actualización anterior que quedó a medias")
    paso(10, "Comprobando la descarga…")
    with open(zip_, "rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != sha:
            raise ValueError("la descarga está dañada")
    shutil.rmtree(prep, ignore_errors=True)
    try:
        entradas = extraer(zip_, prep / "app", lambda f: paso(10 + 15 * f, "Preparando la versión nueva…"))
        log("Extraído: " + ", ".join(entradas))
        paso(28, "Probando la versión nueva…")
        if error := probar(raiz / "python" / "python.exe", prep / "app"):
            raise RuntimeError("la versión nueva no pasó la prueba: " + error)
        log("Prueba correcta")
        paso(45, "Guardando tus datos…")
        if not cerrar_app(raiz, log):
            raise RuntimeError("no se pudo cerrar la app abierta")
        if copia := copia_de_datos(app):
            log("Copia de tus datos: " + copia)
        paso(55, "Cambiando a la versión nueva…")
        for n in entradas:
            if n not in DATOS or not (app / n).exists():
                cambio.poner(prep / "app" / n, "app/" + n)
        (prep / "version.txt").write_text(version, encoding="utf-8")
        cambio.poner(prep / "version.txt", "version.txt")
    except Exception:
        cambio.deshacer()
        raise
    finally:
        shutil.rmtree(prep, ignore_errors=True)
    log("Archivos cambiados")
    return cambio
