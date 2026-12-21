# Instala Docker Engine en WSL2 con todo en D:\dev. Se puede repetir: no borra nada.
# Requisito: WSL activado y la PC reiniciada. Sin tildes a proposito (PowerShell 5.1).
$ErrorActionPreference = 'Stop'
$env:WSL_UTF8 = '1'
$distro = 'techstore-docker'
$imagen = 'D:\dev\downloads\docker-wsl\ubuntu-24.04.5-wsl-amd64.wsl'
$sha    = 'bb415d824822c4b878125729af451a5d18fb13d1cf5cbed9a7393ad64ac6039e'
$disco  = 'D:\dev\wsl\techstore-docker'
$certs  = 'D:\dev\docker\certs'
function Assert-Exito($paso) { if ($LASTEXITCODE -ne 0) { throw "Fallo: $paso (codigo $LASTEXITCODE)" } }

if (-not (Test-Path 'D:\dev\docker\bin\docker.exe')) { throw 'Falta D:\dev\docker\bin\docker.exe (ver D:\claude-kit\ORQUESTACION.md)' }
if ((Get-FileHash $imagen -Algorithm SHA256).Hash -ne $sha) { throw 'La imagen de Ubuntu no coincide con su huella oficial' }

$cfg = Join-Path $HOME '.wslconfig'
if (Test-Path $cfg) { Write-Host "Ya existe $cfg; no se cambia" }
else {
    New-Item -ItemType Directory -Force 'D:\dev\wsl' | Out-Null
    Set-Content $cfg -Encoding ASCII -Value "[wsl2]`r`nmemory=4GB`r`nswap=2GB`r`nswapFile=D:\\dev\\wsl\\swap.vhdx`r`nlocalhostForwarding=true"
}

if (-not (Test-Path 'C:\Program Files\WSL\wsl.exe')) { wsl.exe --update --web-download; Assert-Exito 'actualizar WSL' }

if (-not (Test-Path "$disco\ext4.vhdx")) {
    New-Item -ItemType Directory -Force $disco | Out-Null
    wsl.exe --import $distro $disco $imagen --version 2; Assert-Exito 'crear la distro'
}
wsl.exe -d $distro -u root --exec sh -c "grep -qs systemd=true /etc/wsl.conf || printf '[boot]\nsystemd=true\n' > /etc/wsl.conf"; Assert-Exito 'activar systemd'
wsl.exe --terminate $distro | Out-Null

New-Item -ItemType Directory -Force $certs | Out-Null
icacls.exe $certs /inheritance:r /grant:r "${env:USERNAME}:(OI)(CI)F" | Out-Null; Assert-Exito 'proteger certificados'
$sh = '/mnt/' + $PSScriptRoot.Substring(0,1).ToLower() + $PSScriptRoot.Substring(2).Replace('\','/') + '/configurar-linux.sh'
wsl.exe -d $distro -u root --exec bash $sh /mnt/d/dev/docker/certs; Assert-Exito 'instalar Docker Engine'

$vars = @{ DOCKER_HOST='tcp://localhost:2376'; DOCKER_TLS_VERIFY='1'; DOCKER_CERT_PATH=$certs; DOCKER_CONFIG='D:\dev\docker\config' }
foreach ($k in $vars.Keys) { [Environment]::SetEnvironmentVariable($k, $vars[$k], 'User') }
$ruta = [Environment]::GetEnvironmentVariable('Path','User')
if ($ruta -notlike '*D:\dev\docker\bin*') { [Environment]::SetEnvironmentVariable('Path', $ruta.TrimEnd(';') + ';D:\dev\docker\bin', 'User') }
& "$PSScriptRoot\docker-wsl.ps1" iniciar
