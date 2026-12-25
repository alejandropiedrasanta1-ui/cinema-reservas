# Cinema Reservas en modo desarrollo: http://127.0.0.1:8002
#  - Sin licencia, sin HTTPS (para verlo dentro de Claude o en cualquier navegador).
#  - Se recarga solo al guardar cambios en app_servidor\*.py.
#  - Usa la base local de app_servidor (cinema_data.json de desarrollo), NO la de la app instalada.
# Uso:  pwsh -File servidor_dev.ps1
$ErrorActionPreference = "Stop"
$app = Resolve-Path "$PSScriptRoot\..\app_servidor"
# Python propio del modo desarrollo (copia del de la app instalada, con todas las librerias).
# Antes se usaba directamente el instalado y, al reinstalar la app, el instalador cerraba
# este servidor (cierra todo lo que corre desde su carpeta).
$devPy = Join-Path $PSScriptRoot "_python"
$py = Join-Path $devPy "python.exe"
# Se renueva solo cuando cambia requirements.txt: asi lo que pruebas aqui usa el mismo Python y
# las mismas librerias que viajan en el instalador (antes se quedaba con las del dia que se creo).
$huella = (Get-FileHash (Join-Path $app "requirements.txt") -Algorithm SHA256).Hash
if ((Get-Content (Join-Path $devPy ".requisitos") -ErrorAction SilentlyContinue) -ne $huella) {
    $nuevo = Join-Path $PSScriptRoot "_python_nuevo"
    try {
    if ((Get-Content (Join-Path $nuevo ".requisitos") -ErrorAction SilentlyContinue) -ne $huella) {
        Write-Host "Preparando el Python de desarrollo (solo cuando cambian las librerias)..."
        if (Test-Path $nuevo) { Remove-Item $nuevo -Recurse -Force }
        $ins = Resolve-Path "$PSScriptRoot\..\constructor_instalador"
        $rt = Join-Path $ins "_build\rt"
        if ((Test-Path "$rt\python.exe") -and (Get-Content "$ins\_build\rt.requisitos" -ErrorAction SilentlyContinue) -eq $huella) {
            # el de la ultima compilacion (build.ps1) ya tiene exactamente estas librerias
            robocopy $rt $nuevo /E /NFL /NDL /NJH /NJS /NP | Out-Null
        } else {
            # igual que build.ps1: Python embebido + librerias de requirements.txt (necesita internet)
            $zip = Get-ChildItem "$ins\python-embed" -Filter "python-*-embed-amd64.zip" | Sort-Object { [version]($_.Name -replace '^python-([\d.]+)-.*$', '$1') } | Select-Object -Last 1
            if (-not $zip) { throw "Falta el Python embebido en constructor_instalador\python-embed" }
            $mm = ($zip.Name -replace '^python-(\d+)\.(\d+)\..*$', '$1.$2')
            Expand-Archive $zip.FullName $nuevo -Force
            py -m pip install --target "$nuevo\Lib\site-packages" --platform win_amd64 --python-version $mm `
                --only-binary=:all: --no-compile --disable-pip-version-check -q -r (Join-Path $app "requirements.txt")
            if ($LASTEXITCODE) { Remove-Item $nuevo -Recurse -Force; throw "pip no pudo instalar las librerias del Python de desarrollo" }
        }
        # el ._pth del Python embebido apunta a ..\app: aqui la app es ..\app_servidor
        $pth = Get-ChildItem $nuevo -Filter "python*._pth" | Select-Object -First 1
        @(($pth.BaseName + ".zip"), ".", "Lib\site-packages", "..\..\app_servidor", "import site") | Set-Content $pth.FullName -Encoding ASCII
        Set-Content (Join-Path $nuevo ".requisitos") $huella
    }
        # Se aparta el anterior de un solo golpe (renombrar): si otro servidor de desarrollo lo
        # esta usando, Windows no deja y no se toca nada; se sigue con el anterior.
        $viejo = Join-Path $PSScriptRoot "_python_viejo"
        if (Test-Path $viejo) { Remove-Item $viejo -Recurse -Force -ErrorAction Stop }
        if (Test-Path $devPy) { Rename-Item $devPy $viejo -ErrorAction Stop }
        Rename-Item $nuevo $devPy -ErrorAction Stop
        Remove-Item $viejo -Recurse -Force -ErrorAction SilentlyContinue
    } catch {
        if (-not (Test-Path $py)) { throw }
        # sin internet, o con otro servidor de desarrollo usandolo: se sigue con el que ya habia
        Write-Warning "No se pudo renovar el Python de desarrollo ($($_.Exception.Message)): se usa el anterior."
    }
}
$env:CP_DEV_NO_LICENSE = "1"
$env:CP_NO_BROWSER = "1"
$env:MONGO_URL = "embedded"
$port = if ($env:PORT) { $env:PORT } else { "8002" }
Set-Location $app
# recarga propia (uvicorn --reload se cuelga en Windows cuando no hay consola)
& $py "$PSScriptRoot\recargar.py" "$app" $port
