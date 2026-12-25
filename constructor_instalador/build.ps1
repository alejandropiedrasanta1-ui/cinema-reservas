# Genera CinemaReservas-Setup.exe (instalador todo incluido).
# Interfaz: web (ui_web\index.html + Tailwind) en Edge WebView2 via pywebview;
# si el PC no tiene WebView2 se usa la interfaz PySide6 de respaldo.
# Todo va dentro (Python, librerias, pantallas y la IA): el cliente no baja nada mas.
# Deja en INSTALADOR:
#   CinemaReservas-X-Setup.exe        instalador completo (clientes nuevos y cambios de motor)
#   CinemaReservas-X-app-MOTOR.zip    actualización ligera (~2 MB) para quien ya tiene ese motor
#   SHA256SUMS.txt                    huellas; se publica junto a los otros dos
# Requisitos (solo en el PC que compila): Python 3.12+ con PySide6, pyinstaller y pywebview.
#   py -m pip install PySide6 pyinstaller pywebview
#   Node.js (opcional): recompila ui_web\app.css con Tailwind; sin Node se usa el app.css ya incluido.
# Uso:  powershell -ExecutionPolicy Bypass -File build.ps1 [-EmbedZip ruta\python-3.14.x-embed-amd64.zip]
param(
    [string]$EmbedZip = "$PSScriptRoot\python-embed\python-3.14.11-embed-amd64.zip",
    [string]$Out = (Resolve-Path "$PSScriptRoot\..\..\INSTALADOR").Path
)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"      # la barra de Expand-Archive frena y, sin ventana, se queda colgada
# Python para compilar: el primero que tenga PyInstaller + PySide6 + pywebview
# (el "py" por defecto puede ser una version nueva sin esas librerias).
$pyArgs = $null
$ErrorActionPreference = "Continue"        # PowerShell 5 trata el stderr de Python como error
foreach ($v in @("", "-3.14", "-3.13", "-3.12")) {
    $a = @($v | Where-Object { $_ })
    cmd /c "py $v -c ""import PyInstaller, PySide6, webview"" >nul 2>&1"
    if ($LASTEXITCODE -eq 0) { $pyArgs = $a; break }
}
$ErrorActionPreference = "Stop"
New-Item -ItemType Directory -Force $Out | Out-Null
if ($null -eq $pyArgs) { throw "Ningun Python tiene PyInstaller/PySide6/pywebview. Instala: py -m pip install PySide6 pyinstaller pywebview" }
function py { & py.exe @script:pyArgs @args }
Write-Host ("Python para compilar: " + (& py.exe @pyArgs -c "import sys;print(sys.version.split()[0])"))
$here = $PSScriptRoot
$sys = Resolve-Path "$here\..\app_servidor"
$work = "$here\_build"
$pay = "$work\payload"
if (-not (Test-Path $EmbedZip)) { throw "Falta $EmbedZip (python-3.14.x-embed-amd64.zip de python.org)" }
if ((Split-Path $EmbedZip -Leaf) -notmatch '^python-(\d+)\.(\d+)\.') { throw "No reconozco la version de Python en $EmbedZip" }
$pyMm = "$($Matches[1]).$($Matches[2])"; $pyTag = "$($Matches[1])$($Matches[2])"
$ver = (Get-Content "$sys\version.txt" -Raw).Trim()

if (Test-Path $work) { Get-ChildItem $work -Force | Remove-Item -Recurse -Force }     # si algo esta en uso, se detiene: no mezclar compilaciones
New-Item -ItemType Directory -Force $pay, "$work\rt", "$work\app" | Out-Null

# Comprimir con Python: Compress-Archive tarda minutos con miles de archivos
Set-Content "$work\comprimir.py" @'
import sys, zipfile
from pathlib import Path
de, a = Path(sys.argv[1]), Path(sys.argv[2])
a.unlink(missing_ok=True)
with zipfile.ZipFile(a, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for f in sorted(de.rglob("*")):
        if f.is_file():
            z.write(f, f.relative_to(de).as_posix())
        elif not any(f.iterdir()):
            z.write(f, f.relative_to(de).as_posix() + "/")
'@ -Encoding UTF8
function New-Zip([string]$de, [string]$a) {
    py "$work\comprimir.py" $de $a
    if ($LASTEXITCODE) { throw "No se pudo comprimir $de" }
}

# ── 0) estilos de la interfaz web (Tailwind v4) ──
# Node portatil de modo_desarrollo\_node (si no hay Node instalado en el sistema)
$nodeDir = Get-ChildItem "$here\..\modo_desarrollo\_node" -Directory -Filter "node-v*" -ErrorAction SilentlyContinue | Select-Object -Last 1
if ($nodeDir -and -not (Get-Command node -ErrorAction SilentlyContinue)) { $env:PATH = "$($nodeDir.FullName);$env:PATH" }
if (Get-Command node -ErrorAction SilentlyContinue) {
    Write-Host "[0/4] Tailwind -> ui_web\app.css"
    $tw = "$here\_tailwind"
    New-Item -ItemType Directory -Force $tw | Out-Null
    Push-Location $tw
    try {
        if (-not (Test-Path "$tw\node_modules\tailwindcss")) {
            npm init -y *> $null
            npm i --silent tailwindcss@4.3.5 @tailwindcss/cli@4.3.5
        }
        Copy-Item "$here\ui_web\src.css", "$here\ui_web\index.html" $tw -Force
        npx tailwindcss -i src.css -o "$here\ui_web\app.css" --minify
        if ($LASTEXITCODE) { throw "Tailwind fallo" }
    } finally { Pop-Location }
} else {
    Write-Host "[0/4] Node no instalado: se usa ui_web\app.css existente"
}

# ── 1) runtime: Python embebido + dependencias offline (libs/*.whl) ──
Write-Host "[1/4] Runtime Python $pyMm + dependencias"
Expand-Archive $EmbedZip "$work\rt" -Force
$pth = Get-ChildItem "$work\rt\python*._pth" | Select-Object -First 1
@("python$pyTag.zip", ".", "Lib\site-packages", "..\app", "import site") | Set-Content $pth.FullName -Encoding ASCII
# Solo wheels binarias de ese Python / win_amd64. El PC que compila necesita internet;
# el cliente final NO: todo viaja dentro del instalador.
py -m pip install --target "$work\rt\Lib\site-packages" --platform win_amd64 --python-version $pyMm `
    --only-binary=:all: --no-compile --disable-pip-version-check -q -r "$sys\requirements.txt"
if ($LASTEXITCODE) { throw "pip fallo instalando las dependencias" }
# marca para modo_desarrollo\servidor_dev.ps1: este runtime tiene exactamente estas librerias
Set-Content "$work\rt.requisitos" (Get-FileHash "$sys\requirements.txt" -Algorithm SHA256).Hash
New-Zip "$work\rt" "$pay\runtime.zip"

# ── 2) app: servidor + frontend (sin datos, tests ni mapas) ──
Write-Host "[2/4] Programa"
foreach ($f in "app.py", "actualizador.py", "license_core.py", "notificador.py", "ssl_bootstrap.py", "sync_comprobantes.py", "comprobantes_ui.js", "requirements.txt", "version.txt", "version.json", "icono.ico") {
    Copy-Item "$sys\$f" "$work\app\$f"
}
# Proteccion: el servidor se entrega COMPILADO (.pyc, no texto legible) con el mismo Python
# que se instala, y app.py lleva la huella del modulo de licencia original.
$compile = @'
import hashlib, py_compile, sys
from pathlib import Path
d = Path(sys.argv[1])
def comp(name):
    src, out = d / (name + ".py"), d / (name + ".pyc")
    py_compile.compile(str(src), cfile=str(out), dfile=name + ".py", doraise=True,
                       invalidation_mode=py_compile.PycInvalidationMode.UNCHECKED_HASH)
    src.unlink()
    return out
h = hashlib.sha256(comp("license_core").read_bytes()).hexdigest()
app = d / "app.py"
t = app.read_text(encoding="utf-8")
assert t.count('"__LICENSE_CORE_SHA256__"') == 1, "falta la marca de huella en app.py"
app.write_text(t.replace('"__LICENSE_CORE_SHA256__"', '"%s"' % h), encoding="utf-8")
for n in ("app", "actualizador", "notificador", "ssl_bootstrap", "sync_comprobantes"):
    comp(n)
print("compilado; huella licencia", h[:12])
'@
Set-Content "$work\compilar.py" $compile -Encoding UTF8
& "$work\rt\python.exe" "$work\compilar.py" "$work\app"
if ($LASTEXITCODE) { throw "No se pudo compilar el servidor a .pyc" }
Copy-Item "$sys\themes" "$work\app\themes" -Recurse
Copy-Item "$sys\build" "$work\app\build" -Recurse
Get-ChildItem "$work\app\build" -Recurse -Filter *.map | Remove-Item -Force

# IA que quita el fondo de las imagenes: modelo y motor viajan dentro (ia\preparar_ia.py). Se prepara una vez.
$ia = "$here\_ia"; $iaPy = "$here\ia\_venv\Scripts\python.exe"
if (-not (Test-Path "$ia\ia.json")) {
    Write-Host "      preparando la IA (solo la primera vez)"
    if (-not (Test-Path $iaPy)) { py -m venv "$here\ia\_venv"; & $iaPy -m pip install -q --disable-pip-version-check onnx==1.24.0 numpy==2.5.5; if ($LASTEXITCODE) { throw "pip fallo con onnx" } }
    & $iaPy "$here\ia\preparar_ia.py" $ia
    if ($LASTEXITCODE) { throw "No se pudo preparar la IA" }
}
New-Zip $ia "$pay\ia.zip"

# Motor = todo lo que NO viaja en la actualizacion ligera (Python, librerias y lanzador). Si algo
# de esto cambia, cambia el identificador y los clientes reciben el instalador completo.
$idMotor = @'
import hashlib, importlib.metadata as m, sys
from pathlib import Path
here, srv, embed = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
h = hashlib.sha256()
def suma(n, b): h.update(n.encode() + b"\0" + hashlib.sha256(b).digest())
for f in ("launcher.py", "launcher_qt.py", "puerto.py", "web_launcher.py", "webui.py", "license_ui.py", "ui_common.py", "instalacion.py",
          "ui_web/index.html", "ui_web/app.css", "ui_web/anybody.woff2", "ui_web/poppins-600.woff2"):
    suma(f, (here / f).read_bytes().replace(b"\r\n", b"\n"))
for f in ("requirements.txt", "license_core.py"):
    suma(f, (srv / f).read_bytes().replace(b"\r\n", b"\n"))
suma("icono", (srv / "icono.ico").read_bytes()); suma("logo", (srv / "build/logo.png").read_bytes())
suma("python", embed.read_bytes()); suma("ia", (here / "_ia/ia.json").read_bytes())
for p in ("pyinstaller", "PySide6", "pywebview"): suma(p, m.version(p).encode())
print(h.hexdigest()[:10])
'@
Set-Content "$work\motor.py" $idMotor -Encoding UTF8
$motor = (py "$work\motor.py" $here $sys $EmbedZip | Select-Object -Last 1).Trim()
if ($motor -notmatch '^[0-9a-f]{10}$') { throw "No se pudo calcular el identificador del motor" }
Set-Content "$work\app\motor.txt" $motor -Encoding ASCII -NoNewline
Write-Host "      motor $motor"
New-Zip "$work\app" "$pay\app.zip"

# Novedades de esta version (NOVEDADES.md: "## X.Y.Z" y una linea "- " por cada una)
# El instalador muestra título y detalle: [{t, d}]
$news = @(); $in = $false
foreach ($l in Get-Content "$here\..\NOVEDADES.md" -Encoding UTF8) {
    if ($l -match '^##\s+(\S+)') { $in = $Matches[1] -eq $ver; continue }
    if ($in -and $l -match '^-\s+\*\*(.+?)\*\*\s*(.*)$') { $news += [pscustomobject]@{ t = $Matches[1]; d = $Matches[2].Trim() } }
}
if (-not $news) { throw "NOVEDADES.md no tiene la version $ver" }
[IO.File]::WriteAllText("$pay\novedades.json", (ConvertTo-Json @($news)), (New-Object Text.UTF8Encoding $false))
Copy-Item "$sys\version.txt" "$pay\version.txt"
Copy-Item "$sys\icono.ico" "$pay\icono.ico"
Copy-Item "$sys\icono.ico" "$here\icono.ico" -Force
Copy-Item "$sys\build\logo.png" "$here\logo.png" -Force
Copy-Item "$sys\build\logo.png" "$here\ui_web\logo.png" -Force
Copy-Item "$sys\build\logo.png" "$here\ui_setup\logo.png" -Force
$web = @("--add-data", "$here\ui_web;ui_web")

# Datos de version de los .exe (Propiedades > Detalles; Windows/SmartScreen muestran editor y version)
$vt = (($ver -split '\.') + @('0', '0', '0', '0'))[0..3] -join ', '
function New-VersionFile([string]$path, [string]$desc, [string]$file) {
    @"
VSVersionInfo(
  ffi=FixedFileInfo(filevers=($vt), prodvers=($vt), mask=0x3f, flags=0x0, OS=0x40004,
                    fileType=0x1, subtype=0x0, date=(0, 0)),
  kids=[
    StringFileInfo([StringTable('0C0A04B0', [
      StringStruct('CompanyName', 'Cinema Productions'),
      StringStruct('FileDescription', '$desc'),
      StringStruct('FileVersion', '$ver'),
      StringStruct('InternalName', '$file'),
      StringStruct('LegalCopyright', '(c) $(Get-Date -Format yyyy) Cinema Productions'),
      StringStruct('OriginalFilename', '$file'),
      StringStruct('ProductName', 'Cinema Reservas'),
      StringStruct('ProductVersion', '$ver')])]),
    VarFileInfo([VarStruct('Translation', [0x0C0A, 1200])])
  ]
)
"@ | Set-Content $path -Encoding ASCII
}
New-VersionFile "$work\ver_launcher.txt" "Cinema Reservas" "CinemaProductions.exe"
New-VersionFile "$work\ver_setup.txt" "Instalador de Cinema Reservas" "CinemaReservas-$ver-Setup.exe"

# ── 3) launcher (CinemaProductions.exe: licencia + arranque) ──
# En CARPETA (exe + _lanzador\) y no en un solo archivo: asi no se descomprime en cada
# arranque y la app abre en menos de un segundo.
Write-Host "[3/4] Launcher"
# qtpy: si el PC que compila lo tiene, pywebview arrastra con el un navegador entero (Qt WebEngine, 200 MB)
$fuera = @("matplotlib", "numpy", "qtpy", "webview.platforms.qt") + (@("Network", "Qml", "Quick", "QuickWidgets", "WebEngineCore",
           "WebEngineWidgets", "WebEngineQuick", "WebChannel", "Pdf", "PdfWidgets", "Multimedia", "3DCore", "OpenGL",
           "OpenGLWidgets", "PrintSupport", "DataVisualization", "Svg", "SvgWidgets") | ForEach-Object { "PySide6.Qt$_" })
$ex = @("tkinter") + $fuera | ForEach-Object { "--exclude-module", $_ }
# Qt solo es la interfaz de respaldo (PC sin WebView2): fuera lo que no usa (~60 MB en disco)
$sobra = "_sobra = re.compile(r'(opengl32sw|qt6(quick|qml|pdf|network|opengl|virtualkeyboard|svg|webchannel|positioning)|" +
         "[\\/]translations[\\/]|platforminputcontexts|qpdf|qsvg|networkinformation|[\\/]tls[\\/])', re.I)"
function Invoke-Empaquetar([string]$name, [string[]]$opts, [string]$wp) {
    py -m PyInstaller.utils.cliutils.makespec --name $name --specpath $work @opts
    if ($LASTEXITCODE) { throw "makespec ($name) fallo" }
    $spec = Get-Content "$work\$name.spec" -Raw -Encoding UTF8
    if ($spec -notmatch '(?m)^pyz = PYZ') { throw "spec de $name con un formato inesperado" }
    $spec = $spec -replace '(?m)^pyz = PYZ', ("import re`n$sobra`na.binaries = [x for x in a.binaries if not _sobra.search(x[0])]`n" +
            "a.datas = [x for x in a.datas if not _sobra.search(x[0])]`npyz = PYZ").Replace('$', '$$')
    [IO.File]::WriteAllText("$work\$name.spec", $spec, (New-Object Text.UTF8Encoding $false))
    py -m PyInstaller --noconfirm --distpath "$work\dist" --workpath $wp "$work\$name.spec"
    if ($LASTEXITCODE) { throw "PyInstaller ($name) fallo" }
}
Invoke-Empaquetar "CinemaProductions" (@("--onedir", "--contents-directory", "_lanzador", "--windowed",
    "--icon", "$here\icono.ico", "--version-file", "$work\ver_launcher.txt", "--paths", "$sys",
    "--add-data", "$here\icono.ico;.") + $web + $ex + @("$here\launcher.py")) "$work\pi_launcher"
if ($LASTEXITCODE) { throw "PyInstaller (launcher) fallo" }
New-Zip "$work\dist\CinemaProductions" "$pay\launcher.zip"

# ── 4) instalador ──
# --splash: imagen que aparece AL INSTANTE mientras el instalador se prepara (antes: 5 s sin nada)
Write-Host "[4/4] Instalador"
$exSetup = $fuera | ForEach-Object { "--exclude-module", $_ }          # sin tkinter: el splash usa Tcl/Tk
Invoke-Empaquetar "CinemaReservas-Setup" (@("--onefile", "--windowed", "--icon", "$here\icono.ico",
    "--version-file", "$work\ver_setup.txt", "--splash", "$here\splash.png", "--add-data", "${pay};payload",
    "--add-data", "$here\icono.ico;.", "--add-data", "$here\logo.png;.",
    # pantalla propia del instalador: no cuenta para el motor, se puede cambiar sin obligar a bajar todo
    "--add-data", "$here\ui_setup;ui_setup") + $web + $exSetup + @("$here\setup_app.py")) "$work\pi_setup"
if ($LASTEXITCODE) { throw "PyInstaller (setup) fallo" }
$mb = (Get-Item "$work\dist\CinemaReservas-Setup.exe").Length / 1MB
if ($mb -gt 290) { throw ("El instalador pesa {0:N0} MB: se colo algo que sobra. Revisa _build\dist\CinemaProductions\_lanzador" -f $mb) }
$exe = "CinemaReservas-$ver-Setup.exe"
Get-ChildItem $Out -Filter "CinemaReservas*Setup.exe" | Remove-Item -Force
Copy-Item "$work\dist\CinemaReservas-Setup.exe" "$Out\$exe" -Force
$light = "CinemaReservas-$ver-app-$motor.zip"
Get-ChildItem $Out -Filter "CinemaReservas-*-app-*.zip" | Remove-Item -Force
Copy-Item "$pay\app.zip" "$Out\$light" -Force
$sums = foreach ($f in $exe, $light) { "{0}  {1}" -f (Get-FileHash "$Out\$f" -Algorithm SHA256).Hash.ToLower(), $f }
[IO.File]::WriteAllText("$Out\SHA256SUMS.txt", ($sums -join "`n") + "`n", (New-Object Text.UTF8Encoding $false))
foreach ($f in $exe, $light) { Write-Host ("OK -> {0}\{1} ({2:N1} MB)" -f $Out, $f, ((Get-Item "$Out\$f").Length / 1MB)) }
