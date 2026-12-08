# Entorno local de TechStore (spec 006). Uso: entorno.ps1 iniciar | estado | detener | borrar-datos
# Los demas parametros son para las pruebas. Sin tildes a proposito (PowerShell 5.1).
param(
    [ValidateSet('iniciar', 'estado', 'detener', 'borrar-datos')][string]$Accion = 'estado',
    [ValidatePattern('^techstore-[a-z0-9-]+$')][string]$Proyecto = 'techstore-local',
    [string]$ArchivoClaves,
    [string]$ArchivoCompose = (Join-Path $PSScriptRoot 'compose.yml')
)
$ErrorActionPreference = 'Continue'

$servicios = [ordered]@{
    postgres = @{ Variable = 'TECHSTORE_PG_PORT'; Puerto = '15432' }
    keycloak = @{ Variable = 'TECHSTORE_KEYCLOAK_PORT'; Puerto = '18080' }
    mongo    = @{ Variable = 'TECHSTORE_MONGO_PORT'; Puerto = '27117' }
}
$contrasenas = 'TECHSTORE_PG_ADMIN_PASSWORD', 'TECHSTORE_PG_ERP_PASSWORD', 'TECHSTORE_PG_KEYCLOAK_PASSWORD',
    'TECHSTORE_KEYCLOAK_ADMIN_PASSWORD', 'TECHSTORE_MONGO_ADMIN_PASSWORD', 'TECHSTORE_MONGO_ERP_PASSWORD'
$etiqueta = "label=com.docker.compose.project=$Proyecto"

$conexion = @{ DOCKER_HOST = 'tcp://localhost:2376'; DOCKER_TLS_VERIFY = '1'; DOCKER_CERT_PATH = 'D:\dev\docker\certs'; DOCKER_CONFIG = 'D:\dev\docker\config' }
foreach ($k in $conexion.Keys) { if (-not (Test-Path "env:$k")) { Set-Item "env:$k" $conexion[$k] } }

function Get-Programa($nombre, $alterno) {
    $c = Get-Command $nombre -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) { $c.Source } else { $alterno }
}
$docker = Get-Programa 'docker.exe' 'D:\dev\docker\bin\docker.exe'

function Stop-ConError($mensaje) { Write-Host "ERROR: $mensaje"; exit 1 }

# El entorno es uno por equipo: las claves van en la carpeta principal, no en cada worktree
function Get-RutaClaves {
    $git = Get-Programa 'git.exe' 'D:\dev\git\cmd\git.exe'
    $comun = & $git -C $PSScriptRoot rev-parse --path-format=absolute --git-common-dir
    if ($LASTEXITCODE -ne 0 -or -not $comun) { Stop-ConError 'No se encontro el repositorio de git de esta carpeta' }
    Join-Path (Split-Path $comun -Parent) 'infra\compose\.env'
}

function Assert-Docker {
    & $docker version --format '{{.Server.Version}}' 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Stop-ConError 'Docker esta apagado. Enciendelo con: powershell -NoProfile -File tools/docker-wsl/docker-wsl.ps1 iniciar' }
}

# Si Docker no responde a la consulta se detiene: una lista vacia por error haria creer que no hay datos
function Get-Recurso([string[]]$consulta) {
    $lista = @(& $docker @consulta --filter $etiqueta)
    if ($LASTEXITCODE -ne 0) { Stop-ConError 'Docker dejo de responder. Intentalo otra vez' }
    $lista | Where-Object { $_ }
}

function Get-EstadoServicio {
    $vistos = @{}
    foreach ($linea in (Get-Recurso 'ps', '-a', '--format', 'json')) {
        $c = $linea | ConvertFrom-Json
        $vistos[$c.Names] = if ($c.State -ne 'running') { 'detenido' } elseif ($c.Status -like '*(healthy)*') { 'sano' } elseif ($c.Status -like '*(unhealthy)*') { 'con error' } else { 'iniciando' }
    }
    $estado = [ordered]@{}
    foreach ($s in $servicios.Keys) { $v = $vistos["$Proyecto-$s-1"]; $estado[$s] = if ($v) { $v } else { 'detenido' } }
    $estado
}

function Show-Estado($estado) {
    foreach ($s in $estado.Keys) { Write-Host "${s}: $($estado[$s])" }
    -not ($estado.Values | Where-Object { $_ -ne 'sano' })
}

function Read-Clave {
    $valores = @{}
    if (Test-Path -LiteralPath $ArchivoClaves) {
        foreach ($l in (Get-Content -LiteralPath $ArchivoClaves)) { if ($l -match '^(\w+)=(.+)$') { $valores[$Matches[1]] = $Matches[2].Trim() } }
    }
    $valores
}

function New-Contrasena {
    $letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    $azar = [Security.Cryptography.RandomNumberGenerator]::Create()
    $texto = ''; $b = New-Object byte[] 1
    # 248 = 62 * 4: descartar el resto evita que unas letras salgan mas que otras
    while ($texto.Length -lt 32) { $azar.GetBytes($b); if ($b[0] -lt 248) { $texto += $letras[$b[0] % 62] } }
    $azar.Dispose()
    $texto
}

function New-ArchivoClave {
    New-Item -ItemType Directory -Force (Split-Path $ArchivoClaves -Parent) | Out-Null
    # Primero se protege vacio y despues se escribe
    Set-Content -LiteralPath $ArchivoClaves -Value $null
    $persona = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    icacls.exe $ArchivoClaves /inheritance:r /grant:r "*${persona}:F" | Out-Null
    if ($LASTEXITCODE -ne 0) { Remove-Item -LiteralPath $ArchivoClaves; Stop-ConError "No se pudo proteger $ArchivoClaves" }
    $lineas = @('# Contrasenas locales generadas por entorno.ps1. No las copies ni las subas a git.')
    foreach ($k in $contrasenas) { $lineas += "$k=$(New-Contrasena)" }
    foreach ($s in $servicios.Values) {
        $puerto = [Environment]::GetEnvironmentVariable($s.Variable)
        $lineas += "$($s.Variable)=$(if ($puerto) { $puerto } else { $s.Puerto })"
    }
    Set-Content -LiteralPath $ArchivoClaves -Value $lineas -Encoding ASCII
}

function Assert-PuertoLibre($valores, $estado) {
    foreach ($s in $servicios.Keys) {
        if ($estado[$s] -ne 'detenido') { continue }
        $variable = $servicios[$s].Variable
        $puerto = @([Environment]::GetEnvironmentVariable($variable), $valores[$variable], $servicios[$s].Puerto) | Where-Object { $_ } | Select-Object -First 1
        # Al detener, WSL tarda unos segundos en soltar el puerto
        foreach ($i in 1..10) {
            $uso = Get-NetTCPConnection -State Listen -LocalPort $puerto -ErrorAction SilentlyContinue |
                Where-Object { $_.LocalAddress -in '0.0.0.0', '127.0.0.1', '::', '::1' } | Select-Object -First 1
            if (-not $uso) { break }
            $programa = (Get-Process -Id $uso.OwningProcess -ErrorAction SilentlyContinue).ProcessName
            if ($programa -ne 'wslrelay') { break }
            Start-Sleep 1
        }
        if ($uso) {
            if (-not $programa) { $programa = 'otro programa' }
            Stop-ConError "El puerto $puerto de $s lo usa $programa. Cierralo o cambia $variable en infra/compose/.env"
        }
    }
}

function Start-Entorno {
    $volumenes = Get-Recurso 'volume', 'ls', '-q'
    $valores = Read-Clave
    if ($contrasenas | Where-Object { -not $valores[$_] }) {
        if ($volumenes -or $valores.Count) {
            Stop-ConError 'Hay datos, pero falta infra/compose/.env o esta incompleto. Sin ese archivo no se puede entrar a ellos. Restauralo o usa borrar-datos'
        }
        New-ArchivoClave
        $valores = Read-Clave
    }
    Assert-PuertoLibre $valores (Get-EstadoServicio)

    # Una contrasena del ambiente ganaria a la del archivo
    foreach ($k in $contrasenas) { Remove-Item "env:$k" -ErrorAction SilentlyContinue }
    $compose = 'compose', '--progress', 'quiet', '-p', $Proyecto, '-f', $ArchivoCompose, '--env-file', $ArchivoClaves
    foreach ($s in $servicios.Keys) {
        Write-Host "Preparando $s..."
        & $docker @compose pull --policy missing $s 2>&1 | Out-Null
        if ($LASTEXITCODE -ne 0) { Stop-ConError "No se pudo descargar $s. Revisa tu conexion e inicia otra vez" }
    }
    Write-Host 'Iniciando los tres servicios...'
    & $docker @compose up -d --wait --wait-timeout 300 2>&1 | Out-Null
    $codigo = $LASTEXITCODE
    $estado = Get-EstadoServicio
    $sanos = Show-Estado $estado
    if ($codigo -ne 0 -or -not $sanos) {
        # Keycloak espera a PostgreSQL: se nombra primero el que fallo de verdad
        $falla = @('con error', 'detenido', 'iniciando') | ForEach-Object { $e = $_; $estado.Keys | Where-Object { $estado[$_] -eq $e } } | Select-Object -First 1
        if (-not $falla) { Stop-ConError 'Docker no pudo iniciar el entorno. Intentalo otra vez' }
        Stop-ConError "$falla no respondio a tiempo. Mira sus registros con: docker logs $Proyecto-$falla-1"
    }
    $puerto = (& $docker port "$Proyecto-keycloak-1" 8080) -replace '.*:', ''
    Write-Host "Listo. Keycloak: http://localhost:$puerto (usuario admin, contrasena en infra/compose/.env)"
}

function Remove-Entorno {
    Write-Host "Se borraran las bases, los usuarios y las contrasenas de $Proyecto. No se puede deshacer."
    $respuesta = Read-Host 'Escribe borrar para confirmar'
    if ($respuesta -cne 'borrar') { Write-Host 'No se borro nada.'; exit 1 }
    foreach ($paso in @(@('ps', '-aq'), @('rm', '-f')), @(@('volume', 'ls', '-q'), @('volume', 'rm')), @(@('network', 'ls', '-q'), @('network', 'rm'))) {
        $ids = @(Get-Recurso $paso[0])
        if (-not $ids) { continue }
        $quitar = $paso[1]
        & $docker @quitar @ids | Out-Null
        if ($LASTEXITCODE -ne 0) { Stop-ConError 'No se pudo borrar todo. Intentalo otra vez' }
    }
    if (Test-Path -LiteralPath $ArchivoClaves) { Remove-Item -LiteralPath $ArchivoClaves -ErrorAction Stop }
    Write-Host 'Datos borrados. El siguiente inicio crea todo de nuevo.'
}

if (-not $ArchivoClaves) { $ArchivoClaves = Get-RutaClaves }
Assert-Docker
switch ($Accion) {
    'iniciar' { Start-Entorno }
    'estado' { if (-not (Show-Estado (Get-EstadoServicio))) { exit 1 } }
    'detener' {
        $ids = @(Get-Recurso 'ps', '-q')
        if ($ids) { & $docker stop @ids | Out-Null; if ($LASTEXITCODE -ne 0) { Stop-ConError 'No se pudo detener. Intentalo otra vez' } }
        Write-Host 'Entorno detenido. Tus datos se conservan.'
    }
    'borrar-datos' { Remove-Entorno }
}
exit 0
