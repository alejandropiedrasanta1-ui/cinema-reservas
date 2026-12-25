"""Genera splash.png: la imagen que el instalador muestra AL INSTANTE mientras se prepara
(PyInstaller --splash). Sale de la propia pantalla (ui_setup/index.html#state=splash), así siempre se
parecen. Usa Edge o Chrome. Uso: py gen_splash.py"""
import os
import subprocess
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
W, H = 560, 320
edge = next(p for p in (Path(os.environ.get(v, "C:/")) / ruta for v in ("ProgramFiles(x86)", "ProgramFiles")
                        for ruta in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")) if p.exists())
destino = HERE / "splash.png"
antes = destino.stat().st_mtime if destino.exists() else 0
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as perfil:
    subprocess.run([str(edge), "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--allow-file-access-from-files", "--virtual-time-budget=3000", "--user-data-dir=" + perfil,
                    "--window-size=%d,%d" % (W, H), "--screenshot=" + str(destino),
                    (HERE / "ui_setup" / "index.html").as_uri() + "#state=splash"], check=True, timeout=60,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(50):                                  # el navegador contesta antes de terminar de escribirla
        if destino.exists() and destino.stat().st_mtime > antes and destino.stat().st_size > 10_000:
            break
        time.sleep(0.2)
    else:
        raise SystemExit("El navegador no generó splash.png")
print("splash.png", W, "x", H)
