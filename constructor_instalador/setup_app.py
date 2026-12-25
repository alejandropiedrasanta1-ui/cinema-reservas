"""Instalador de Cinema Reservas. Todo incluido, sin internet, sin admin.

Seguro ante fallos: la versión nueva se extrae y se prueba en _nuevo\\ con la app todavía abierta;
solo entonces se cierra la app y se cambian las carpetas (instantáneo). Si algo falla, la versión
anterior queda como estaba. Ver instalacion.py.

Payload (junto al exe, en _MEIPASS/payload):
  runtime.zip  -> Python embebido + dependencias ya instaladas
  app.zip      -> servidor + frontend (carpeta SISTEMA sin datos)
  ia.zip       -> la IA que quita el fondo de las imágenes (modelo y motor): no se baja nada después
  launcher.zip -> CinemaProductions.exe + _lanzador\\ (activacion de licencia + arranque)
  version.txt, icono.ico
"""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import time
import traceback
import winreg
import zipfile
from pathlib import Path

from PySide6.QtCore import QRectF, Qt, QThread, QTimer, Signal
from PySide6.QtGui import QColor, QFont, QLinearGradient, QPainter, QPixmap
from PySide6.QtWidgets import (QApplication, QLabel, QPlainTextEdit, QPushButton, QWidget)

import instalacion as inst
from ui_common import (Frameless, GradientButton, RoundWinButton, font, paint_bokeh,
                       res_path)

NO_WINDOW = 0x08000000
EXE_NAME = "CinemaProductions.exe"
UNINSTALL_KEY = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\CinemaReservas"
SERVER_MODULES = ("app", "actualizador", "license_core", "notificador", "ssl_bootstrap", "sync_comprobantes")

STEPS = [
    "Revisar tu equipo",
    "Preparar el programa",
    "Preparar los componentes",
    "Probar la versión nueva",
    "Guardar tus datos y cambiar",
    "Crear los accesos",
]
W, H = 900, 640
TEAL, BRONZE = "#14808a", "#a97a4c"


def _registrada() -> Path | None:
    """Carpeta que apuntó en Windows la última instalación."""
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY) as k:
            p = Path(str(winreg.QueryValueEx(k, "InstallLocation")[0]))
            return p if p.is_absolute() else None
    except (OSError, ValueError):
        return None


def donde_esta() -> tuple[Path | None, str]:
    """(carpeta donde ya está instalada o con reservas de antes, aviso si su disco no está conectado)."""
    if "--carpeta" in sys.argv[:-1]:              # la abre la propia app para actualizarse
        p = Path(sys.argv[sys.argv.index("--carpeta") + 1])
        if inst.es_nuestra(p):
            return p, ""
    if os.environ.get("CP_INSTALL_DIR"):          # pruebas: sin accesos ni registro
        p = Path(os.environ["CP_INSTALL_DIR"])
        return (p if inst.es_nuestra(p) else None), ""
    p, siempre = _registrada(), inst.carpeta_de_siempre()
    if p and inst.es_nuestra(p):
        return p, ""
    if inst.es_nuestra(siempre):
        return siempre, ""
    if p and not Path(p.anchor).exists():
        return None, "Tus reservas están en %s, y ese disco no está conectado." % p.anchor
    return None, ""


def install_dir() -> Path:
    if os.environ.get("CP_INSTALL_DIR"):
        return Path(os.environ["CP_INSTALL_DIR"])
    return donde_esta()[0] or inst.carpeta_de_siempre()


def discos() -> list[dict]:
    """Los discos de esta computadora donde se puede instalar, para enseñarlos en la pantalla."""
    import ctypes
    k, out = ctypes.windll.kernel32, []
    k.SetErrorMode(1)                             # un lector de tarjetas vacío no debe abrir «Inserte un disco»
    hay = k.GetLogicalDrives()
    for i in range(26):
        raiz = "%s:\\" % chr(65 + i)
        if not hay >> i & 1 or k.GetDriveTypeW(raiz) not in (2, 3):
            continue
        try:
            uso = shutil.disk_usage(raiz)
        except OSError:
            continue
        nombre = ctypes.create_unicode_buffer(261)
        k.GetVolumeInformationW(raiz, nombre, 261, None, None, None, None, 0)
        out.append({"letra": raiz[:2], "nombre": nombre.value, "freeMB": uso.free >> 20, "totalMB": uso.total >> 20})
    return out


RUTA_MAX = 100          # más larga, algún archivo de dentro pasaría de los 260 caracteres de Windows


def destino_para(elegida: Path, actual: Path | None) -> tuple[Path | None, str, str]:
    """(carpeta final, motivo si no sirve, aviso). Siempre una carpeta solo para la app: si la elegida tiene
    otras cosas (o es un disco entero), se usa «Cinema Reservas» dentro. Así desinstalar no toca nada ajeno."""
    import ctypes
    if not elegida.is_absolute() or str(elegida).startswith("\\\\"):
        return None, "En una carpeta de red no funciona bien.", ""
    tipo = ctypes.windll.kernel32.GetDriveTypeW(elegida.anchor)      # 2 extraíble, 3 fijo, 4 red, 5 CD
    if tipo not in (2, 3, 6):
        return None, "En un disco de red no funciona bien." if tipo == 4 else "Ese disco no se puede usar.", ""
    if actual and elegida != actual and elegida.is_relative_to(actual):
        return None, "Esa carpeta está dentro de la que ya usas.", ""
    try:
        if inst.es_nuestra(elegida) or (elegida != Path(elegida.anchor) and elegida.is_dir() and not any(elegida.iterdir())):
            p = elegida
        else:
            p = elegida / inst.NOMBRE
            if p.exists() and not inst.es_nuestra(p) and any(p.iterdir()):
                return None, "Ahí ya hay una carpeta «%s» con otras cosas." % inst.NOMBRE, ""
    except OSError:
        return None, "Windows no deja abrir esa carpeta.", ""
    if len(str(p)) > RUTA_MAX:
        return None, "Esa ruta es demasiado larga.", ""
    if actual and p != actual and inst.es_nuestra(p) and (p / "app" / "cinema_data.json").exists():
        return None, "Ahí ya hay otra Cinema Reservas con sus reservas.", ""
    # ¿se puede escribir ahí sin ser administrador? Se prueba de verdad y no se deja rastro
    base = p
    while not base.exists():
        base = base.parent
    prueba = base / ("cr_prueba_%d" % os.getpid())
    try:
        prueba.mkdir()
        (prueba / "a.txt").write_text("a", encoding="ascii")
    except OSError:
        return None, "Ahí Windows pide permisos de administrador.", ""
    finally:
        shutil.rmtree(prueba, ignore_errors=True)
    nube = [os.environ.get(v) for v in ("OneDrive", "OneDriveConsumer", "OneDriveCommercial")]
    if any(n and p.is_relative_to(n) for n in nube):
        return p, "", "OneDrive puede bloquearla mientras sube archivos. Mejor fuera de OneDrive."
    if tipo == 2:
        return p, "", "Conecta siempre este disco antes de abrirla."
    return p, "", ""


def _version() -> str:
    try:
        return res_path("payload/version.txt").read_text(encoding="utf-8").strip()
    except Exception:
        return "1.0.0"


def _news() -> list[dict]:
    """Novedades de esta versión, {t: título, d: detalle} (las escribe build.ps1 desde NOVEDADES.md)."""
    try:
        return json.loads(res_path("payload/novedades.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []


def _cuenta(t: Path) -> dict:
    """Cuántas reservas y socios quedaron en su sitio: se enseñan al terminar."""
    try:
        d = json.loads((inst.carpeta_datos(t / "app") / "cinema_data.json").read_text(encoding="utf-8"))
        return {"reservas": len(d.get("reservations") or []), "socios": len(d.get("socios") or [])}
    except (OSError, ValueError, AttributeError):
        return {}


RELEASES_URL = "https://github.com/alejandropiedrasanta1-ui/cinema-reservas"


def installed_version(t: Path) -> str:
    """Version ya instalada en esa carpeta ("" si no hay)."""
    try:
        if (t / EXE_NAME).exists():
            return (t / "version.txt").read_text(encoding="utf-8").strip()
    except Exception:
        pass
    return ""


def space_needed_mb() -> int:
    """MB que ocupara lo instalado (tamaño descomprimido de los paquetes + margen)."""
    total = 0
    for name in ("app.zip", "runtime.zip", "launcher.zip", "ia.zip"):
        try:
            with zipfile.ZipFile(res_path("payload/" + name)) as z:
                total += sum(i.file_size for i in z.infolist())
        except Exception:
            pass
    return int(total / 1024 / 1024) + 150      # + precompilado y margen (se prepara aparte, junto a lo instalado)


def ia_al_dia(t: Path) -> bool:
    """¿Ya está instalada esta misma IA, entera? Entonces no se vuelve a escribir (son 120 MB)."""
    try:
        with zipfile.ZipFile(res_path("payload/ia.zip")) as z:
            return (t / "ia" / "ia.json").read_bytes() == z.read("ia.json") and \
                all((t / "ia" / i.filename).stat().st_size == i.file_size for i in z.infolist() if not i.is_dir())
    except (OSError, KeyError, zipfile.BadZipFile):
        return False


def free_space_mb(t: Path) -> int:
    try:
        p = t if t.exists() else Path(t.anchor or "C:\\")
        return int(shutil.disk_usage(p).free / 1024 / 1024)
    except Exception:
        return 0


def desktop_dir() -> Path:
    try:
        import ctypes
        buf = ctypes.create_unicode_buffer(260)
        ctypes.windll.shell32.SHGetFolderPathW(0, 0x0000, 0, 0, buf)
        if buf.value:
            return Path(buf.value)
    except Exception:
        pass
    return Path(os.environ.get("USERPROFILE", "")) / "Desktop"


def desktop_shortcut_exists() -> bool:
    return (desktop_dir() / "Cinema Reservas.lnk").exists()


def _claro(e: Exception) -> str:
    """El fallo en palabras sencillas. El detalle técnico queda en el registro."""
    n = getattr(e, "winerror", None)
    if isinstance(e, zipfile.BadZipFile):
        return "El instalador llegó dañado o incompleto. Descárgalo otra vez."
    if n == 112 or getattr(e, "errno", None) == 28:
        return "El disco se llenó mientras se instalaba. Libera espacio y vuelve a intentarlo."
    if n in (225, 226):
        return "Tu antivirus bloqueó un archivo de Cinema Reservas. Permítelo en el antivirus y vuelve a intentarlo."
    if isinstance(e, PermissionError) or n in (5, 32, 33):
        return ("Windows no dejó cambiar un archivo: otro programa o el antivirus lo está usando. "
                "Cierra Cinema Reservas, espera un momento y vuelve a intentarlo.")
    if isinstance(e, OSError):
        return "Windows dio un error al copiar los archivos (%s)." % (e.strerror or e)
    return str(e)


def tamano_ventana() -> tuple[int, int]:
    """Tamaño de la ventana sin pasarse de la pantalla: en portátiles pequeños o con la escala de
    Windows al 125-150 % los botones quedaban debajo de la barra de tareas."""
    try:
        import ctypes
        from ctypes import wintypes
        r = wintypes.RECT()
        ctypes.windll.user32.SystemParametersInfoW(0x30, 0, ctypes.byref(r), 0)      # zona sin la barra de tareas
        escala = max(96, ctypes.windll.user32.GetDpiForSystem()) / 96
        ancho = max(480, min(1080, int((r.right - r.left) / escala) - 16, int((int((r.bottom - r.top) / escala) - 16) * 1080 / 640)))
        return ancho, round(ancho * 640 / 1080)             # la pantalla se dibuja a 1080 × 640 y se ajusta sin deformarse
    except Exception:
        return 1080, 640


def close_splash() -> None:
    """Cierra la imagen que PyInstaller muestra al abrir el instalador (--splash)."""
    try:
        import pyi_splash  # solo existe dentro del .exe
        pyi_splash.close()
    except Exception:
        pass


def _app_env() -> dict:
    """Entorno para abrir la app al terminar: sin variables de prueba heredadas (si el
    instalador lo lanzo una app con CP_TEST_LOCAL_VERSION, la app nueva no debe creerse vieja)."""
    return {k: v for k, v in os.environ.items() if not k.startswith("CP_TEST_")}


def _q(v) -> str:
    """Texto literal de PowerShell (aguanta apostrofes en rutas, p. ej. C:\\Users\\O'Brien)."""
    return "'" + str(v).replace("'", "''") + "'"


def _run(cmd, **kw):
    return subprocess.run(cmd, creationflags=NO_WINDOW, capture_output=True, text=True,
                          errors="ignore", **kw)


class InstallJob:
    """Trabajo de instalacion, independiente de la interfaz (Qt o web).
    Avisa con callbacks: step(i), progress(pct), log(texto), finished_ok(ok, error)."""

    def __init__(self, target: Path, step, progress, log, finished_ok, options=None):
        self.target = target
        self.step, self.progress, self.log, self.finished_ok = step, progress, log, finished_ok
        self.options = {"desktop": True, **(options or {})}
        actual = donde_esta()[0]                         # si se eligió otra carpeta, lo de antes se muda
        self.mudar = actual if actual and actual != target else None
        self._base = 0.0

    # progreso interno: cada paso ocupa un tramo
    def _set(self, frac_in_step: float, span: float):
        self.progress(min(100.0, self._base + span * frac_in_step))

    def run(self):
        t, pay, prep = self.target, res_path("payload"), self.target / "_nuevo"
        self.registro: list[str] = []
        antes = installed_version(t)
        vieja, estrena = self.mudar, not t.exists()
        cambio, turno, turno_viejo = inst.Cambio(t), inst.Turno(t), inst.Turno(vieja or t)
        if not turno.tomar() or (vieja and not turno_viejo.tomar()):
            turno.soltar()
            self._log("Ya hay otra instalación en marcha.")
            self.finished_ok(False, "Cinema Reservas ya se está instalando en otra ventana.")
            return
        try:
            # 1 ─ preparar
            self.step(0)
            self._base = 0
            self._log("Cinema Reservas %s en %s%s" % (_version(), t, " (antes %s)" % antes if antes else ""))
            if cambio.recuperar():
                self._log("Se recuperó una instalación anterior que quedó a medias.")
            shutil.rmtree(prep, ignore_errors=True)
            need, free = space_needed_mb() + (inst.tamano_datos(vieja) >> 20 if vieja else 0), free_space_mb(t)
            if free and free < need:
                raise RuntimeError("No hay espacio suficiente en el disco: se necesitan %d MB y quedan "
                                   "%d MB libres. Libera espacio y vuelve a intentarlo." % (need, free))
            t.mkdir(parents=True, exist_ok=True)
            self.progress(3)

            # 2 ─ programa y 3 ─ motor, en _nuevo\ (la app anterior sigue intacta, incluso abierta)
            self.step(1)
            self._base = 3
            self._log("Preparando el programa…")
            programa = inst.extraer(pay / "app.zip", prep / "app", lambda f: self._set(f, 12))
            self.step(2)
            self._base = 15
            self._log("Preparando Python y las librerías (FastAPI, uvicorn…)")
            inst.extraer(pay / "runtime.zip", prep / "python", lambda f: self._set(f, 24))
            self._base = 39
            lanzador = inst.extraer(pay / "launcher.zip", prep, lambda f: self._set(f, 11))
            self._base = 50
            ia = not ia_al_dia(t)
            if ia:
                self._log("Preparando la IA que quita el fondo de las imágenes…")
                inst.extraer(pay / "ia.zip", prep / "ia", lambda f: self._set(f, 10))

            # 4 ─ probar antes de reemplazar nada
            self.step(3)
            self._log("Probando la versión nueva antes de cambiar nada…")
            py = prep / "python" / "python.exe"
            if error := inst.probar(py, prep / "app"):
                raise RuntimeError("La versión nueva no pasó la prueba en este equipo.\n" + error)
            self.progress(68)
            self._log("Prueba correcta. Dejándola lista para abrir rápido…")
            # -s/-p: las rutas quedan como en su carpeta definitiva
            _run([str(py), "-m", "compileall", "-q", "-j", "0", "-s", str(prep), "-p", str(t),
                  str(prep / "python" / "Lib" / "site-packages")])
            self.progress(80)

            # 5 ─ cerrar la app, copia de los datos y cambio (menos de un segundo)
            self.step(4)
            if not inst.cerrar_app(t, self._log):
                raise RuntimeError("No se pudo cerrar Cinema Reservas. Ciérrala y vuelve a intentarlo.")
            if vieja:
                self._log("Moviendo tus datos desde %s…" % vieja)
                if not inst.cerrar_app(vieja, self._log):
                    raise RuntimeError("No se pudo cerrar Cinema Reservas. Ciérrala y vuelve a intentarlo.")
                n = inst.mudar_datos(vieja, t, programa, lambda f: self.progress(80 + 6 * f))
                self._log("%d archivos tuyos copiados y comprobados." % n)
            if copia := inst.copia_de_datos(t / "app"):
                self._log("Copia de tus datos: " + copia)
            self._log("Cambiando a la versión %s…" % _version())
            (prep / "version.txt").write_text(_version(), encoding="utf-8")
            if (pay / "icono.ico").exists():
                shutil.copy2(pay / "icono.ico", prep / "icono.ico")
            try:
                cambio.poner(prep / "python", "python")
                if ia:
                    cambio.poner(prep / "ia", "ia")
                for n in programa:                       # los datos del cliente no se tocan
                    if n not in inst.DATOS or not (t / "app" / n).exists():
                        cambio.poner(prep / "app" / n, "app/" + n)
                for n in [*lanzador, "icono.ico", "version.txt"]:
                    if (prep / n).exists():
                        cambio.poner(prep / n, n)
            except Exception:
                self._log("Algo falló: se devuelve la versión anterior.")
                cambio.deshacer()
                raise
            cambio.confirmar()
            self._migrate_old(t)
            # el servidor viene compilado (.pyc): quitar el codigo legible de versiones
            # anteriores y cualquier modulo puesto a mano que pudiera suplantar al original
            for mod in SERVER_MODULES:
                if (t / "app" / (mod + ".pyc")).exists():
                    (t / "app" / (mod + ".py")).unlink(missing_ok=True)
            shutil.rmtree(t / "app" / "__pycache__", ignore_errors=True)
            env = t / "app" / ".env"
            if not env.exists():
                env.write_text("# Cinema Reservas - base de datos local (sin internet).\n"
                               "# Para usar MongoDB propio: Base de Datos dentro de la app.\n"
                               "MONGO_URL=embedded\nDB_NAME=cinema_productions\n", encoding="utf-8")
            for d in ("backups", "uploads", "logs"):
                (t / "app" / d).mkdir(exist_ok=True)
            inst.quitar_fallo(t / "app")
            self.progress(92)

            # 6 ─ accesos directos + desinstalador (si fallan, el programa ya quedó instalado)
            self.step(5)
            if not os.environ.get("CP_INSTALL_DIR"):
                self._log("Creando accesos directos y registrando el desinstalador…")
                try:
                    self._shortcuts(t)
                    self._register(t)
                except OSError as e:
                    self._log("Aviso: no se pudieron crear todos los accesos (%s)" % e)
            if vieja:                                    # lo último: todo lo nuevo ya está en su sitio y comprobado
                quedo = inst.vaciar(vieja, 12)
                self._log("Se quitó la carpeta anterior." if not quedo else "Aviso: en %s quedó sin borrar: %s" % (vieja, ", ".join(quedo)))
            self.progress(100)
            self._log("Listo.")
            turno.soltar()                               # antes de abrir la app recién instalada
            self.finished_ok(True, "")
        except Exception as e:
            self._log(traceback.format_exc())
            if antes:
                inst.anotar_fallo(t / "app", str(e)[:400], self.registro)
            turno.soltar()
            if vieja and not antes:                      # la mudanza no terminó: la de antes sigue entera, no dejar una copia a medias
                shutil.rmtree(prep, ignore_errors=True)
                inst.vaciar(t)
            self.finished_ok(False, _claro(e))
        finally:
            turno_viejo.soltar()
            shutil.rmtree(prep, ignore_errors=True)
            if estrena:
                try:
                    t.rmdir()                            # solo si quedó vacía: no se llegó a instalar nada
                except OSError:
                    pass
            self._guardar_registro()

    def _log(self, texto: str) -> None:
        self.registro.append(time.strftime("%H:%M:%S ") + texto)
        self.log(texto)

    def _guardar_registro(self) -> None:
        """Para soporte: instalador.log en la carpeta de la app (o en los temporales, si no se instaló)."""
        try:
            p = self.target / "instalador.log" if installed_version(self.target) \
                else Path(tempfile.gettempdir()) / "CinemaReservas-instalador.log"
            p.write_text("\n".join(self.registro), encoding="utf-8")
        except OSError:
            pass

    # ── helpers de Windows ────────────────────────────────────────
    def _migrate_old(self, t: Path):
        """Quita restos del instalador anterior (Inno Setup, build PyInstaller onedir).
        Los datos (reservas, respaldos, ssl) no se tocan."""
        old = [t / "_internal", t / "unins000.exe", t / "unins000.dat", t / "unins000.msg",
               t / "favicon.ico"]
        if os.environ.get("CP_INSTALL_DIR"):
            old = [t / "_internal"]
        gone = []
        for p in old:
            if p.exists():
                shutil.rmtree(p, ignore_errors=True) if p.is_dir() else p.unlink(missing_ok=True)
                gone.append(p.name)
        if os.environ.get("CP_INSTALL_DIR"):
            return
        try:   # entrada de "Aplicaciones" del instalador viejo (misma app, ahora la gestiona este)
            winreg.DeleteKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Uninstall"
                                                      r"\{A1B4C0DE-CINE-4A11-B3E5-CPRO2025APP01}_is1")
            gone.append("registro del instalador anterior")
        except OSError:
            pass
        desk = Path(os.environ.get("USERPROFILE", "")) / "Desktop" / "Cinema Productions.lnk"
        grp = Path(os.environ.get("APPDATA", "")) / "Microsoft/Windows/Start Menu/Programs/Cinema Productions"
        if desk.exists():
            desk.unlink(missing_ok=True)
            gone.append(desk.name)
        if grp.exists():
            shutil.rmtree(grp, ignore_errors=True)
            gone.append("grupo del menu Inicio anterior")
        if gone:
            self._log("Se limpió la instalación anterior: " + ", ".join(gone))

    def _shortcuts(self, t: Path):
        exe, ico = t / EXE_NAME, t / "icono.ico"
        desk = desktop_dir()
        start = Path(os.environ.get("APPDATA", "")) / "Microsoft/Windows/Start Menu/Programs/Cinema Reservas"
        start.mkdir(parents=True, exist_ok=True)
        links = [(start / "Cinema Reservas.lnk", "", "Abrir Cinema Reservas"),
                 (start / "Detener Cinema Reservas.lnk", "--stop", "Cerrar el servidor local"),
                 (start / "Desinstalar Cinema Reservas.lnk", "--uninstall", "Desinstalar")]
        if self.options.get("desktop", True):
            links.insert(0, (desk / "Cinema Reservas.lnk", "", "Abrir Cinema Reservas"))
        else:                                   # el cliente no lo quiere: quitar el de antes
            (desk / "Cinema Reservas.lnk").unlink(missing_ok=True)
        ps = ["$s=New-Object -ComObject WScript.Shell"]
        for p, args, desc in links:
            ps.append("$l=$s.CreateShortcut(%s);$l.TargetPath=%s;$l.Arguments=%s;"
                      "$l.WorkingDirectory=%s;$l.IconLocation=%s;$l.Description=%s;$l.Save()"
                      % tuple(_q(v) for v in (p, exe, args, t, ico, desc)))
        r = _run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ";".join(ps)])
        if r.returncode != 0:
            self._log("Aviso: no se pudieron crear todos los accesos (%s)" % r.stderr.strip()[:200])

    def _register(self, t: Path):
        with winreg.CreateKey(winreg.HKEY_CURRENT_USER, UNINSTALL_KEY) as k:
            def s(n, v):
                winreg.SetValueEx(k, n, 0, winreg.REG_SZ, v)
            s("DisplayName", "Cinema Reservas")
            s("DisplayVersion", _version())
            s("Publisher", "Cinema Productions")
            s("InstallLocation", str(t))
            s("DisplayIcon", str(t / "icono.ico"))
            s("UninstallString", '"%s" --uninstall' % (t / EXE_NAME))
            try:                        # no hay desinstalación silenciosa: no anunciarla
                winreg.DeleteValue(k, "QuietUninstallString")
            except OSError:
                pass
            s("Comments", "Gestor de reservas de eventos")
            s("URLInfoAbout", RELEASES_URL)
            s("URLUpdateInfo", RELEASES_URL + "/releases/latest")
            s("HelpLink", RELEASES_URL)
            s("InstallDate", time.strftime("%Y%m%d"))
            winreg.SetValueEx(k, "NoModify", 0, winreg.REG_DWORD, 1)
            winreg.SetValueEx(k, "NoRepair", 0, winreg.REG_DWORD, 1)
            try:   # tamaño que muestra Windows en "Aplicaciones instaladas" (KB)
                kb = sum(f.stat().st_size for f in t.rglob("*") if f.is_file()) // 1024
                winreg.SetValueEx(k, "EstimatedSize", 0, winreg.REG_DWORD, int(min(kb, 0xFFFFFFFF)))
            except Exception:
                pass


class Installer(QThread):
    """Envoltura Qt de InstallJob (interfaz de respaldo)."""
    step = Signal(int)
    progress = Signal(float)
    log = Signal(str)
    finished_ok = Signal(bool, str)

    def __init__(self, target: Path):
        super().__init__()
        self.target = target

    def run(self):
        InstallJob(self.target, self.step.emit, self.progress.emit, self.log.emit,
                   self.finished_ok.emit).run()


# ─────────────────────────── UI web (WebView2) ─────────────────────────
class SetupApi:
    """Funciones que la pagina ui_web llama con window.pywebview.api.<nombre>()."""

    def __init__(self):
        self._win = None
        self._busy = False
        self._actual, self._aviso = donde_esta()
        self._target = install_dir()

    def _carpeta(self) -> dict:
        """Lo que cambia en la pantalla según la carpeta elegida."""
        mueve = bool(self._actual and self._actual != self._target)
        return {"path": str(self._target), "actual": str(self._actual or ""), "mueve": mueve, "aviso": self._aviso, "motivo": "",
                "installed": installed_version(self._target) or installed_version(self._actual or self._target),
                "needMB": space_needed_mb() + (inst.tamano_datos(self._actual) >> 20 if mueve else 0),
                "freeMB": free_space_mb(self._target)}

    def elegir_carpeta(self):
        """Abre la ventana de Windows para elegir carpeta o disco."""
        if self._busy:
            return None
        import webview
        tipo = getattr(getattr(webview, "FileDialog", None), "FOLDER", None)
        desde = self._target
        while not desde.exists():
            desde = desde.parent
        r = self._win.w.create_file_dialog(webview.FOLDER_DIALOG if tipo is None else tipo, directory=str(desde))
        if not r:
            return None
        return self.fijar_carpeta(r if isinstance(r, str) else r[0])

    def elegir_disco(self, letra):
        raiz = str(letra)[:2].upper() + "\\"
        if self._busy:
            return None
        for p in (self._actual, inst.carpeta_de_siempre()):       # en su propio disco se queda donde siempre
            if p and p.anchor.upper() == raiz:
                self._target, self._aviso = p, ""
                return self._carpeta()
        return self.fijar_carpeta(raiz)

    def fijar_carpeta(self, ruta):
        if self._busy:
            return None
        p, motivo, aviso = destino_para(Path(str(ruta)), self._actual)
        if motivo:
            return {**self._carpeta(), "path": str(ruta), "motivo": motivo}
        self._target, self._aviso = p, aviso
        return self._carpeta()

    def init(self):
        return {"view": "setup", "version": _version(), "steps": STEPS, "discos": discos(), **self._carpeta(),
                # --auto: lo abre la propia app al actualizarse; empieza sin pedir clic
                "news": _news(),
                "autoStart": "--auto" in sys.argv, "desktopExists": desktop_shortcut_exists()}

    def install(self, options=None):
        if self._busy:
            return False
        self._busy = True
        w = self._win
        opts = dict(options or {})

        def done(ok: bool, err: str):
            self._busy = False
            keep = bool(not ok and installed_version(self._target))     # la versión anterior sigue sana
            if ok:
                self._actual = self._target
            w.push(phase="done" if ok else "error", error=(err or "")[:400],
                   autoOpen=bool(ok and opts.get("open")), keep=keep, cuenta=_cuenta(self._target) if ok else {})
            if ok and opts.get("open"):
                threading.Timer(1.6, self.open_app).start()   # "Abrir al terminar"

        last = {"t": 0.0, "v": -1.0}

        def progress(v: float):        # limita envios durante la extraccion, sin perder saltos
            now = time.monotonic()
            if now - last["t"] >= 0.05 or abs(v - last["v"]) >= 3 or v >= 100:
                last.update(t=now, v=v)
                w.push(pct=v)

        job = InstallJob(self._target, lambda i: w.push(step=i), progress,
                         lambda s: w.push(log=s), done, options={"desktop": opts.get("desktop", True)})
        threading.Thread(target=job.run, daemon=True).start()
        return True

    def open_app(self):
        aqui = self._target if (self._target / EXE_NAME).exists() else self._actual or self._target      # una mudanza que falló: la de antes
        try:
            subprocess.Popen([str(aqui / EXE_NAME)], cwd=str(aqui), env=_app_env(),
                             creationflags=NO_WINDOW | 0x00000008)
        except OSError:          # el antivirus puede retener el .exe recién creado: decirlo en vez de esperar para siempre
            self._win.push(phase="done", autoOpen=False, error="Windows no dejó abrir Cinema Reservas todavía. "
                           "Espera un momento y vuelve a pulsar, o ábrela desde el menú Inicio.")
            return
        self._win.close()

    def ver_carpeta(self):
        try:
            os.startfile(self._target)
        except OSError:
            pass

    def copy(self, text):
        """Portapapeles con acentos (si la página no puede copiar por su cuenta)."""
        subprocess.run(["clip"], input=str(text).encode("utf-16"), creationflags=NO_WINDOW)

    def minimize(self):
        self._win.minimize()

    def close(self):
        if not self._busy:
            self._win.close()


def run_web() -> None:
    import webui
    api = SetupApi()
    # página propia del instalador (ui_setup): no la comparte con el lanzador
    webui._page_url = lambda view: res_path("ui_setup/index.html").resolve().as_uri() + "#pw=1&view=" + view
    api._win = webui.Window(api, "setup", *tamano_ventana(), "Instalar Cinema Reservas", fondo="#6b3bd1" if api._actual else "#ffffff")
    api._win.can_close = lambda: not api._busy
    api._win.w.events.shown += lambda *_: close_splash()    # la ventana ya se ve: quitar la imagen
    # carpeta propia: WebView2 no deja usar la de la app mientras esta sigue abierta
    carpeta = Path(tempfile.gettempdir()) / "CinemaReservasInstalador"
    webui.start(carpeta)
    for _ in range(20):                                     # Edge tarda un momento en soltar sus archivos
        shutil.rmtree(carpeta, ignore_errors=True)
        if not carpeta.exists():
            break
        time.sleep(0.25)


# ─────────────────────────────── UI ────────────────────────────────
class SetupWindow(Frameless):
    HERO = 262

    def __init__(self):
        super().__init__()
        self.setFixedSize(W, H)
        self.drag_height = self.HERO
        self.version = _version()
        self.target = install_dir()
        self.cur_step = -1
        self.pct = 0.0
        self.shown_pct = 0.0
        self.done = False
        self.worker = None
        self._logo = QPixmap(str(res_path("logo.png"))) if res_path("logo.png").exists() else QPixmap()
        self._build()
        self.center()
        self._tm = QTimer(self)
        self._tm.timeout.connect(self._tick)
        self._tm.start(16)

    # fondo: hero cinematografico + cuerpo oscuro
    def paint_bg(self, p: QPainter, r: QRectF):
        p.fillRect(r, QColor("#081821"))
        hero = QRectF(0, 0, r.width(), self.HERO + 60)
        g = QLinearGradient(hero.topLeft(), hero.bottomRight())
        g.setColorAt(0, QColor("#06222c"))
        g.setColorAt(0.5, QColor("#12303a"))
        g.setColorAt(1, QColor("#3c2f2a"))
        p.fillRect(hero, g)
        paint_bokeh(p, QRectF(380, 0, 520, self.HERO), 11, ["#7fe3ee", "#f1c28a", "#ffffff", "#e8a07a"], 30)
        fade = QLinearGradient(0, self.HERO - 90, 0, self.HERO + 60)
        fade.setColorAt(0, QColor(8, 24, 33, 0))
        fade.setColorAt(1, QColor("#081821"))
        p.fillRect(QRectF(0, self.HERO - 90, r.width(), 150), fade)
        # divisor vertical
        p.setPen(QColor(255, 255, 255, 22))
        p.drawLine(int(W * 0.5) - 28, self.HERO + 30, int(W * 0.5) - 28, H - 40)
        # chip
        chip = QRectF(48, 224, 330, 30)
        p.setPen(Qt.PenStyle.NoPen)
        p.setBrush(QColor(8, 70, 85, 190))
        p.drawRoundedRect(chip, 4, 4)
        p.setPen(QColor("#4de3f2"))
        p.setFont(font(10, QFont.Weight.Bold))
        p.drawText(chip, Qt.AlignmentFlag.AlignCenter,
                   "v%s  ·  todo incluido  ·  no necesita internet" % self.version)
        if not self._logo.isNull():
            p.drawPixmap(QRectF(48, 38, 56, 56).toRect(),
                         self._logo.scaled(56, 56, Qt.AspectRatioMode.KeepAspectRatio,
                                           Qt.TransformationMode.SmoothTransformation))

    def _lbl(self, text, size, weight=QFont.Weight.Normal, color="#e8f1f4", geo=None, wrap=False,
             align=None):
        l = QLabel(text, self)
        l.setFont(font(size, weight))
        l.setStyleSheet("color:%s;background:transparent;" % color)
        l.setWordWrap(wrap)
        if geo:
            l.setGeometry(*geo)
        if align:
            l.setAlignment(align)
        return l

    def _build(self):
        self._lbl("CINEMA", 21, QFont.Weight.Black, "#ffffff", (116, 44, 130, 40))
        self._lbl("PRODUCTIONS", 13, QFont.Weight.Black, "#ffffff", (116, 66, 160, 30))
        self._lbl("Instalar Cinema Reservas", 31, QFont.Weight.Bold, "#ffffff", (46, 118, 620, 58))
        self._lbl("Gestor de reservas de eventos, 100% local en tu PC", 13.5, QFont.Weight.Normal,
                  "#d6e4e8", (48, 178, 620, 30))

        pin = RoundWinButton("pin", "#2fb6b2", self)
        mn = RoundWinButton("min", "#6f8bff", self)
        mx = RoundWinButton("max", "#4fd08a", self)
        cl = RoundWinButton("close", "#f26b5e", self)
        for i, b in enumerate((pin, mn, mx, cl)):
            b.move(W - 44 * 4 - 19 * 3 - 36 + i * 63, 28)
        pin.clicked.connect(self._toggle_pin)
        mn.clicked.connect(self.showMinimized)
        mx.setEnabled(False)
        cl.clicked.connect(self._close)
        self._pinbtn = pin

        self._lbl("PASOS", 10.5, QFont.Weight.DemiBold, "#8fa4ab", (52, 296, 200, 22))
        self.step_lbls = []
        for i, s in enumerate(STEPS):
            l = self._lbl("", 11.5, QFont.Weight.Normal, "#8fa4ab", (52, 332 + i * 44, 360, 30))
            self.step_lbls.append(l)
        self._paint_steps()

        rx, rw = int(W * 0.5) + 6, W - int(W * 0.5) - 6 - 48
        self.title = self._lbl("Todo listo para instalar", 17, QFont.Weight.Bold, "#ffffff",
                               (rx, 296, rw, 36))
        self.track = QWidget(self)
        self.track.setGeometry(rx, 372, rw, 20)
        self.track.setStyleSheet("background:#1d3340;border-radius:10px;")
        self.fill = QWidget(self.track)
        self.fill.setGeometry(0, 0, 0, 20)
        self.fill.setStyleSheet("background:qlineargradient(x1:0,y1:0,x2:1,y2:0,stop:0 %s,stop:1 %s);"
                                "border-radius:10px;" % (TEAL, "#4de3f2"))
        self.info = self._lbl("Todo incluido: no necesita internet ni permisos de administrador. "
                              "Al actualizar, tus datos se conservan.", 11, QFont.Weight.Normal, "#a9b9be", (rx, 410, rw, 74), wrap=True)
        self.info.setAlignment(Qt.AlignmentFlag.AlignTop | Qt.AlignmentFlag.AlignLeft)
        self.btn = GradientButton("INSTALAR", TEAL, BRONZE, self, 74)
        self.btn.setGeometry(rx, 494, rw, 74)
        self.btn.clicked.connect(self._on_button)
        self.det_btn = QPushButton("Ver detalles", self)
        self.det_btn.setGeometry(rx, 580, 140, 28)
        self.det_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.det_btn.setStyleSheet("QPushButton{background:transparent;color:#8fa4ab;border:none;text-align:left;"
                                   "font-size:13px;}QPushButton:hover{color:#fff;}")
        self.det_btn.clicked.connect(self._toggle_details)
        self.dir_btn = QPushButton("Cambiar carpeta", self)
        self.dir_btn.setGeometry(rx + 150, 580, 160, 28)
        self.dir_btn.setCursor(Qt.CursorShape.PointingHandCursor)
        self.dir_btn.setStyleSheet(self.det_btn.styleSheet())
        self.dir_btn.clicked.connect(self._elegir_carpeta)
        self.details = QPlainTextEdit(self)
        self.details.setReadOnly(True)
        self.details.setGeometry(rx, 296, rw, 270)
        self.details.setFont(font(9, QFont.Weight.Normal, "Consolas"))
        self.details.setStyleSheet("QPlainTextEdit{background:#06141b;color:#9fc3cb;border:1px solid #1d3340;"
                                   "border-radius:10px;padding:8px;}")
        self.details.hide()
        self._lbl("Cinema Productions", 10.5, QFont.Weight.Normal, "#516870", (52, 604, 260, 22))

    # ── interaccion ──────────────────────────────────────────────
    def _toggle_pin(self):
        on = not bool(self.windowFlags() & Qt.WindowType.WindowStaysOnTopHint)
        self.setWindowFlag(Qt.WindowType.WindowStaysOnTopHint, on)
        self.show()
        self._pinbtn.set_pinned(on)

    def _elegir_carpeta(self):
        from PySide6.QtWidgets import QFileDialog
        if self.worker is not None or self.done:
            return
        r = QFileDialog.getExistingDirectory(self, "¿Dónde quieres instalar Cinema Reservas?", self.target.anchor)
        if not r:
            return
        p, motivo, aviso = destino_para(Path(r), donde_esta()[0])
        if p:
            self.target = p
        self.info.setText(motivo or "Se instala en %s. %s" % (self.target, aviso))

    def _toggle_details(self):
        vis = not self.details.isVisible()
        self.details.setVisible(vis)
        for w in (self.title, self.track, self.info, self.btn):
            w.setVisible(not vis)
        self.det_btn.setText("Ocultar detalles" if vis else "Ver detalles")
        self.det_btn.raise_()

    def _close(self):
        if self.worker is not None and self.worker.isRunning():
            return
        self.close()

    def _paint_steps(self):
        for i, l in enumerate(self.step_lbls):
            if self.done or i < self.cur_step:
                l.setText("✓   " + STEPS[i])
                l.setStyleSheet("color:#4fd08a;background:transparent;")
            elif i == self.cur_step:
                l.setText(">   " + STEPS[i])
                l.setStyleSheet("color:#4de3f2;background:transparent;")
            else:
                l.setText("·   " + STEPS[i])
                l.setStyleSheet("color:#8fa4ab;background:transparent;")

    def _on_button(self):
        if self.done:
            exe = self.target / EXE_NAME
            subprocess.Popen([str(exe)], cwd=str(self.target), env=_app_env(), creationflags=NO_WINDOW | 0x00000008)
            self.close()
            return
        if self.worker is not None:
            return
        self.dir_btn.hide()
        self.btn.setEnabled(False)
        self.btn.setText("INSTALANDO...")
        self.title.setText("Preparando la instalación…")
        self.worker = Installer(self.target)
        self.worker.step.connect(self._on_step)
        self.worker.progress.connect(lambda v: setattr(self, "pct", v))
        self.worker.log.connect(lambda s: self.details.appendPlainText(s))
        self.worker.finished_ok.connect(self._on_done)
        self.worker.start()

    def _on_step(self, i: int):
        self.cur_step = i
        self.title.setText(STEPS[i] + "…")
        self._paint_steps()

    def _on_done(self, ok: bool, err: str):
        self.worker = None
        if ok:
            self.done = True
            self.pct = 100
            self._paint_steps()
            self.title.setText("Cinema Reservas está lista")
            self.info.setText("La tienes en el escritorio y en el menú Inicio. Tienes 3 días de prueba "
                              "gratis. Si ya compraste, escribe tu clave en Ajustes › Licencia.")
            self.btn.setText("ABRIR CINEMA RESERVAS")
            self.btn.setEnabled(True)
            if "--auto" in sys.argv:              # actualizacion automatica: reabrir la app
                QTimer.singleShot(1500, self._on_button)
        else:
            self.title.setText("No se pudo instalar")
            self.info.setText(err.split("\n")[0][:170])       # caben 3-4 líneas; el resto está en «Ver detalles»
            self.info.setStyleSheet("color:#ff8f8f;background:transparent;")
            self.btn.setText("REINTENTAR")
            self.btn.setEnabled(True)

    def _tick(self):
        self.shown_pct += (self.pct - self.shown_pct) * 0.12
        if abs(self.pct - self.shown_pct) < 0.1:
            self.shown_pct = self.pct
        w = int(self.track.width() * self.shown_pct / 100)
        self.fill.setFixedWidth(max(0, w) if w > 0 else 0)
        self.fill.setVisible(w > 4)


def main():
    try:
        import webui
        if webui.available():
            run_web()
            return
    except Exception:
        traceback.print_exc()          # sin WebView2 / error: interfaz Qt de respaldo
    app = QApplication(sys.argv)
    app.setStyle("Fusion")
    win = SetupWindow()
    win.show()
    close_splash()
    if "--auto" in sys.argv:                      # actualizacion desde la app: empezar sola
        QTimer.singleShot(800, win._on_button)
    sys.exit(app.exec())


if __name__ == "__main__":
    main()
