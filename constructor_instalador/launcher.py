"""CinemaProductions.exe (instalado): licencia -> arranque del motor -> ventana de la app
(ventana propia de Windows con WebView2; sin WebView2, en el navegador).

  CinemaProductions.exe              abre la app (pide licencia si falta)
  CinemaProductions.exe --stop       cierra el servidor local
  CinemaProductions.exe --uninstall  desinstala (conserva datos si el cliente quiere)
  CinemaProductions.exe --aplicar <zip> <sha256> <version>
                                     instala una actualización ligera y abre la app; si la versión
                                     nueva no arranca, vuelve sola a la anterior
"""
from __future__ import annotations

import os
import socket
import subprocess
import sys
import threading
import time
import webbrowser
import winreg
from pathlib import Path

import puerto

NO_WINDOW = 0x08000000
HOME = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent
_prespawned = {"proc": None}


def _temporales() -> None:
    """Los archivos temporales de la app (y de su ventana y su servidor) también quedan en su carpeta."""
    if not getattr(sys, "frozen", False) or "--uninstall" in sys.argv:
        return
    t = HOME / "temp"
    try:
        t.mkdir(exist_ok=True)
    except OSError:
        return
    antes = Path(os.environ.get("TEMP") or t)
    os.environ["TEMP"] = os.environ["TMP"] = str(t)

    def limpiar() -> None:                            # restos de un cierre brusco, y lo que antes de la 1.21.9 se dejaba fuera
        import shutil
        fuera = [antes / n for n in ("CinemaReservasUpdate", "CinemaReservasInstalador", "CinemaReservas-instalador.log")]
        for p, edad in [*((p, 2 * 86400) for p in t.iterdir()), *((p, 3600) for p in fuera if antes != t)]:
            try:
                if time.time() - p.stat().st_mtime > edad:
                    shutil.rmtree(p, ignore_errors=True) if p.is_dir() else p.unlink()
            except OSError:
                pass
    threading.Thread(target=limpiar, daemon=True).start()


_temporales()


def _server_script(app_dir: Path):
    """app.pyc (compilado, versiones nuevas) o app.py (instalaciones anteriores)."""
    for name in ("app.pyc", "app.py"):
        if (app_dir / name).exists():
            return name
    return None


def _spawn_server():
    app_dir, py = HOME / "app", HOME / "python" / "pythonw.exe"
    script = _server_script(app_dir)
    if not py.exists() or not script:
        return None
    try:                                              # antes que el servidor: si los dos lo crean a la vez no casan
        import ssl_bootstrap
        if not (ssl_bootstrap._cert_dir() / "cert.pem").exists():
            ssl_bootstrap.ensure_local_certificate()
    except Exception:
        pass                                          # lo creará el servidor
    log = open(app_dir / "server_log.txt", "w", encoding="utf-8", errors="ignore")
    return subprocess.Popen([str(py), script], cwd=str(app_dir), stdout=log, stderr=subprocess.STDOUT,
                            creationflags=NO_WINDOW, env={**os.environ, "CP_NO_BROWSER": "1", "CP_MANAGED_INSTALL": "1"})


def _early_prespawn() -> None:
    """Rapidez: con licencia valida, el servidor arranca en cuanto se abre el programa,
    antes incluso de cargar Qt y la ventana (asi ambas cosas ocurren a la vez)."""
    if len(sys.argv) > 1 and sys.argv[1].lower() in ("--stop", "--uninstall", "--aplicar"):
        return
    if (HOME / "_anterior" / "cambio.json").exists():
        return                                        # hay un cambio de versión en marcha o a medias: main() decide
    if puerto.abierto(8001, 0.15):
        return                                        # ya esta corriendo
    try:
        import license_core
        if not license_core.check_local().valid:
            return
        _prespawned["proc"] = _spawn_server()
    except Exception:
        _prespawned["proc"] = None


_early_prespawn()

# Qt es solo la interfaz de respaldo (PC sin WebView2): se carga desde launcher_qt.py y solo si
# hace falta. Cargarla siempre retrasaba cada apertura unos 0.3 s.
import instalacion as inst
import license_core as lic

PORT = 8001
UNINSTALL_KEY = r"Software\Microsoft\Windows\CurrentVersion\Uninstall\CinemaReservas"


def port_open(timeout=0.4) -> bool:
    return puerto.abierto(PORT, timeout)


def base_url() -> str:
    """El servidor usa HTTPS con certificado local si puede (ssl_bootstrap), si no HTTP."""
    import ssl
    try:
        ctx = ssl.create_default_context()
        ctx.check_hostname, ctx.verify_mode = False, ssl.CERT_NONE
        with socket.create_connection(("127.0.0.1", PORT), timeout=1.5) as s:
            with ctx.wrap_socket(s, server_hostname="localhost"):
                return "https://localhost:%d" % PORT
    except Exception:
        return "http://localhost:%d" % PORT


def version() -> str:
    try:
        return (HOME / "version.txt").read_text(encoding="utf-8").strip()
    except Exception:
        return ""


def ps_quote(p) -> str:
    """Ruta como texto literal de PowerShell (aguanta apostrofes, p. ej. C:\\Users\\O'Brien)."""
    return "'" + str(p).replace("'", "''") + "'"


def _flush_server() -> None:
    """Pide al servidor que guarde todo en disco antes de detenerlo (max. ~3 s)."""
    if not port_open(0.2):
        return
    try:
        import ssl
        import urllib.request
        ctx = ssl._create_unverified_context()      # certificado local autofirmado
        for scheme in ("https", "http"):
            try:
                req = urllib.request.Request("%s://127.0.0.1:%d/api/system/flush" % (scheme, PORT),
                                             data=b"", method="POST")
                urllib.request.urlopen(req, timeout=3, context=ctx if scheme == "https" else None).read()
                return
            except Exception:
                continue
    except Exception:
        pass


def stop_server() -> None:
    _flush_server()
    ps = ("$h=%s;Get-Process | Where-Object { $_.Path -and $_.Path.StartsWith($h, "
          "[StringComparison]::OrdinalIgnoreCase) } | Stop-Process -Force -ErrorAction SilentlyContinue"
          % ps_quote(str(HOME / "python") + "\\"))
    subprocess.run(["powershell", "-NoProfile", "-NonInteractive", "-Command", ps],
                   creationflags=NO_WINDOW)


def prespawn_server() -> None:
    """Rapidez: arranca el servidor YA, mientras se dibuja la pantalla de carga (antes se
    esperaba a que la pantalla terminara de cargar: ~1 s perdido en cada apertura)."""
    if _prespawned["proc"] is None and not port_open(0.15):
        try:
            _prespawned["proc"] = _spawn_server()
        except Exception:
            _prespawned["proc"] = None


def start_server(ui) -> None:
    app_dir, py = HOME / "app", HOME / "python" / "pythonw.exe"
    if not py.exists() or not _server_script(app_dir):
        ui.failed("Instalacion incompleta", "Vuelve a ejecutar el instalador de Cinema Reservas.")
        return
    ui.status(55, "Iniciando servidor…", "")
    proc = _prespawned["proc"]
    _prespawned["proc"] = None                    # "Reintentar" vuelve a lanzarlo de cero
    if proc is None or (proc.poll() is not None and not port_open()):
        proc = _spawn_server()
    for i in range(1500):                         # hasta 45 s, mirando cada 0.03 s
        if port_open(0.25):
            url = base_url()
            opener = getattr(ui, "open", None)       # interfaz web: ventana propia de Windows
            ui.status(100, "Abriendo Cinema Reservas…" if opener else "Abriendo en tu navegador…", url)
            (opener or webbrowser.open)(url)
            ui.status(100, "Cinema Reservas esta corriendo", "Puedes cerrar esta ventana")
            ui.done()
            return
        if proc.poll() is not None:
            tail = ""
            try:
                tail = (app_dir / "server_log.txt").read_text(encoding="utf-8", errors="ignore")[-400:]
            except Exception:
                pass
            if proc.returncode == 3:
                ui.failed("Licencia no valida", "Abre Cinema Reservas de nuevo para activarla.")
            else:
                ui.failed("El servidor se cerro al iniciar", tail or "Revisa app\\server_log.txt")
            return
        if i % 10 == 0:
            ui.status(min(98, 55 + i * 0.05), None, "esperando servidor (%ds)" % (i * 0.03 + 1))
        time.sleep(0.03)
    ui.failed("El servidor no respondio", "Revisa app\\server_log.txt (¿puerto %d ocupado?)" % PORT)


# ── desinstalar ──────────────────────────────────────────────────
def _desktop() -> Path:
    """Escritorio real (puede estar en OneDrive), el mismo que usa el instalador."""
    try:
        import ctypes
        buf = ctypes.create_unicode_buffer(260)
        ctypes.windll.shell32.SHGetFolderPathW(0, 0x0000, 0, 0, buf)
        if buf.value:
            return Path(buf.value)
    except Exception:
        pass
    return Path(os.environ.get("USERPROFILE", "")) / "Desktop"


def do_uninstall(wipe: bool) -> bool:
    """Detiene el servidor y programa el borrado para cuando este proceso termine
    (el .exe esta en uso mientras corre, igual que el bootloader de PyInstaller)."""
    if wipe:                      # desinstalar todo: liberar este equipo de la licencia (si hay internet)
        try:
            lic.deactivate_online()
        except Exception:
            pass
    stop_server()
    start = Path(os.environ.get("APPDATA", "")) / "Microsoft/Windows/Start Menu/Programs/Cinema Reservas"
    prueba = bool(os.environ.get("CP_INSTALL_DIR"))     # instalación de prueba: no puso accesos ni registro, no los quita
    paths = [] if prueba else [_desktop() / "Cinema Reservas.lnk",
                               Path(os.environ.get("USERPROFILE", "")) / "Desktop" / "Cinema Reservas.lnk", start]
    paths += [HOME / "python", HOME / "ia", HOME / Path(sys.executable).name, HOME / "_lanzador",
             HOME / "icono.ico", HOME / "version.txt"]
    paths += [HOME / n for n in ("temp", "_descargas", "_nuevo", "_anterior", "instalador.log")]
    if not wipe:
        paths += [HOME / "app" / "build", HOME / "ventana.json"]
    elif HOME == inst.carpeta_de_siempre().resolve():
        paths += [HOME]
    else:                         # carpeta elegida por el cliente: solo lo nuestro, nunca lo que él guarde ahí
        paths += [HOME / n for n in inst.PROPIOS]
    q = ps_quote
    me, parent, exe = os.getpid(), os.getppid(), str(Path(sys.executable).resolve())
    home = str(HOME) + "\\"
    # 1) espera a que cierre este proceso (y el bootloader de PyInstaller)
    # 2) cierra lo que siga abierto desde la carpeta: otra ventana de la app, el servidor
    #    y los procesos de WebView2 que usan su perfil (carpeta webview)
    # 3) borra, reintentando unos segundos por si algo tarda en soltar los archivos
    # 0) quita los recordatorios que Windows tenia programados para la app
    toasts = ("try{[void][Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, "
              "ContentType = WindowsRuntime];$tn=[Windows.UI.Notifications.ToastNotificationManager]::"
              "CreateToastNotifier('CinemaProductions.CinemaReservas');"
              "foreach($s in @($tn.GetScheduledToastNotifications())){$tn.RemoveFromSchedule($s)};"
              "[Windows.UI.Notifications.ToastNotificationManager]::History.Clear('CinemaProductions.CinemaReservas')}catch{};")
    ps = toasts + ("$ids=@(%d);$p=Get-Process -Id %d -EA 0;if($p -and $p.Path -eq %s){$ids+=%d};"
          "Wait-Process -Id $ids -Timeout 90 -EA 0;"
          "$h=%s;Get-Process | ? { $_.Path -and $_.Path.StartsWith($h,[StringComparison]::OrdinalIgnoreCase) } "
          "| Stop-Process -Force -EA 0;"
          "Get-CimInstance Win32_Process -Filter \"Name='msedgewebview2.exe'\" -EA 0 | "
          "? { $_.CommandLine -and $_.CommandLine.IndexOf($h,[StringComparison]::OrdinalIgnoreCase) -ge 0 } | "
          "ForEach-Object { Stop-Process -Id $_.ProcessId -Force -EA 0 };"
          "Start-Sleep -Milliseconds 800;$paths=@(%s);"
          "for($i=0;$i -lt 10;$i++){ $left=@($paths | ? { Test-Path -LiteralPath $_ }); if(-not $left){break};"
          " $left | ForEach-Object { Remove-Item -LiteralPath $_ -Recurse -Force -EA 0 }; Start-Sleep 1 };"
          "if((Test-Path -LiteralPath $h) -and -not (Get-ChildItem -LiteralPath $h -Force)){Remove-Item -LiteralPath $h -Force -EA 0}"
          % (me, parent, q(exe), parent, q(home), ",".join(q(p) for p in paths)))
    cmd = ["powershell", "-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", ps]
    # consola oculta (PowerShell no arranca con DETACHED_PROCESS) en su propio grupo
    detached = NO_WINDOW | 0x00000200            # CREATE_NO_WINDOW | NEW_PROCESS_GROUP
    try:    # BREAKAWAY_FROM_JOB: que no muera junto con este proceso si corre dentro de un "job"
        subprocess.Popen(cmd, creationflags=detached | 0x01000000)
    except OSError:
        subprocess.Popen(cmd, creationflags=detached)
    for key in () if prueba else (UNINSTALL_KEY, r"Software\Classes\AppUserModelId\CinemaProductions.CinemaReservas",
                                  r"Software\Classes\cinemareservas"):
        _delete_reg_tree(key)
    return True


def _delete_reg_tree(key: str) -> None:
    """Borra una clave de HKCU con todas sus subclaves (winreg.DeleteKey no es recursivo)."""
    try:
        with winreg.OpenKey(winreg.HKEY_CURRENT_USER, key) as k:
            subs = []
            i = 0
            while True:
                try:
                    subs.append(winreg.EnumKey(k, i))
                    i += 1
                except OSError:
                    break
        for sub in subs:
            _delete_reg_tree(key + "\\" + sub)
        winreg.DeleteKey(winreg.HKEY_CURRENT_USER, key)
    except OSError:
        pass


# ── actualización ligera ─────────────────────────────────────────
def update_starter(zip_path: str, sha: str, new_v: str):
    """start_server para la pantalla de arranque: cambia el programa y lo abre."""
    def go(ui) -> None:
        app, registro, turno = HOME / "app", [], inst.Turno(HOME)
        if not turno.tomar():
            ui.failed("Ya se está instalando", "Espera a que termine la otra ventana.")
            return

        def volver(cambio, motivo: str) -> None:
            inst.cerrar_app(HOME)                     # si la app vieja sigue abierta: que no queden dos ventanas
            stop_server()
            if cambio:
                cambio.deshacer()
            inst.anotar_fallo(app, motivo, registro)
            turno.soltar()
            ui.status(40, "Volviendo a la versión anterior…", "Tus datos están intactos")
            start_server(ui)

        try:
            cambio = inst.aplicar_ligera(HOME, Path(zip_path), sha, new_v,
                                         lambda pct, txt: ui.status(pct, "Actualizando a la %s" % new_v, txt), registro)
        except Exception as e:
            volver(None, str(e)[:400])
            return
        try:                                          # ya sin la ventana vieja: que no se abra otra a la vez
            import webui
            webui.single_instance()
        except Exception:
            pass

        def abrir(url: str) -> None:                  # respondió: la versión nueva se queda
            cambio.confirmar()
            turno.soltar()
            inst.quitar_fallo(app)
            inst.version_en_windows(new_v)
            Path(zip_path).unlink(missing_ok=True)
            (getattr(ui, "open", None) or webbrowser.open)(url)

        from types import SimpleNamespace
        start_server(SimpleNamespace(
            status=lambda pct, title, detail: ui.status(60 + pct * 0.4, title and "Abriendo la %s…" % new_v, detail),
            done=ui.done, open=abrir,
            failed=lambda title, detail: volver(cambio, "launch_timeout: %s. %s" % (title, detail))))
    return go


# ── interfaz web (WebView2): flujo comun con macOS en web_launcher.py ──
def run_web(view: str, reason: str = "", start=start_server) -> int:
    if view == "splash" and start is start_server:
        prespawn_server()
    import web_launcher
    rc = web_launcher.run(view, reason, version=version, start_server=start,
                          stop_server=stop_server, do_uninstall=do_uninstall,
                          una_ventana=start is start_server)      # al actualizar se cierra la app: ventana aparte
    if _prespawned["proc"] is not None:          # se cerro antes de usarlo: no dejarlo solo
        _prespawned["proc"] = None
        stop_server()
    return rc


def main() -> int:
    arg = sys.argv[1].lower() if len(sys.argv) > 1 else ""
    if arg == "--stop":
        stop_server()
        return 0
    if inst.Turno(HOME).ocupado():           # se está actualizando: su ventana ya está a la vista
        return 0
    try:
        if inst.Cambio(HOME).recuperar():    # una actualización quedó a medias (p. ej. se fue la luz)
            inst.anotar_fallo(HOME / "app", "swap: la actualización se interrumpió", [])
    except OSError:
        pass                                 # algo está en uso: se intenta otra vez al próximo arranque
    try:
        import webui
        web = webui.available()
    except Exception:
        web = False
    starter = start_server
    if arg == "--aplicar" and len(sys.argv) >= 5:
        starter = update_starter(*sys.argv[2:5])
        if web:
            return run_web("splash", start=starter)
    if web and arg not in ("--uninstall", "--aplicar") and not webui.single_instance():
        webui.focus_app_window()              # ya hay uno abierto (o arrancando)
        return 0

    st = lic.check_local()
    if not st.valid and st.key and arg != "--uninstall":
        lic.recheck_online()                  # gracia vencida / licencia antigua: revalidar ya
        st = lic.check_local()
    elif st.valid and lic.needs_recheck():
        threading.Thread(target=lic.recheck_online, daemon=True).start()

    if arg not in ("--uninstall", "--aplicar") and st.valid and port_open():   # ya esta corriendo: solo abrir
        if web:
            try:
                import web_launcher
                return web_launcher.open_running(base_url(), stop_server)
            except Exception:
                pass
        webbrowser.open(base_url())
        return 0
    if web:
        try:
            if arg == "--uninstall":
                return run_web("uninstall")
            return run_web("splash" if st.valid else "license", lic.screen_reason(st))
        except Exception:
            import traceback
            traceback.print_exc()          # sin WebView2 / error: interfaz Qt de respaldo
            st = lic.check_local()

    import launcher_qt
    return launcher_qt.main(arg, st, starter, version, do_uninstall)


if __name__ == "__main__":
    sys.exit(main())
