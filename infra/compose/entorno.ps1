# Entorno local de TechStore (spec 006). Uso: entorno.ps1 iniciar | estado | detener | borrar-datos
# Los demas parametros son para las pruebas. Sin tildes a proposito (PowerShell 5.1).
param(
    [ValidateSet('iniciar', 'estado', 'detener', 'borrar-datos')][string]$Accion = 'estado',
    [ValidatePattern('^techstore-[a-z0-9-]+$')][string]$Proyecto = 'techstore-local',
    [string]$ArchivoClaves,
    [string]$ArchivoCompose = (Join-Path $PSScriptRoot 'compose.yml')
)
$ErrorActionPreference = 'Continue'
. (Join-Path $PSScriptRoot 'comun.ps1')

$servicios = [ordered]@{
    postgres = @{ Variable = 'TECHSTORE_PG_PORT'; Puerto = '15432' }
    keycloak = @{ Variable = 'TECHSTORE_KEYCLOAK_PORT'; Puerto = '18080' }
    mongo    = @{ Variable = 'TECHSTORE_MONGO_PORT'; Puerto = '27117' }
}
$contrasenas = 'TECHSTORE_PG_ADMIN_PASSWORD', 'TECHSTORE_PG_ERP_PASSWORD', 'TECHSTORE_PG_KEYCLOAK_PASSWORD',
    'TECHSTORE_KEYCLOAK_ADMIN_PASSWORD', 'TECHSTORE_MONGO_ADMIN_PASSWORD', 'TECHSTORE_MONGO_ERP_PASSWORD'
# Las usa el servidor, no los tres servicios: se pueden agregar a un entorno que ya tiene datos (CU-19, CU-08)
$clavesServidor = 'TECHSTORE_KEYCLOAK_ADMIN_SECRET', 'TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET', 'TECHSTORE_AUDIT_KEY', 'TECHSTORE_DEVICE_CODE_KEY'
$etiqueta = "label=com.docker.compose.project=$Proyecto"

$conexion = @{ DOCKER_HOST = 'tcp://localhost:2376'; DOCKER_TLS_VERIFY = '1'; DOCKER_CERT_PATH = 'D:\dev\docker\certs'; DOCKER_CONFIG = 'D:\dev\docker\config' }
foreach ($k in $conexion.Keys) { if (-not (Test-Path "env:$k")) { Set-Item "env:$k" $conexion[$k] } }

$docker = Get-Programa 'docker.exe' 'D:\dev\docker\bin\docker.exe'

function Assert-Docker {
    & $docker version --format '{{.Server.Version}}' 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Stop-ConError 'Docker esta apagado. Enciendelo con: powershell -NoProfile -File infra/docker-wsl/docker-wsl.ps1 iniciar' }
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

function New-ArchivoClave {
    $lineas = @('# Contrasenas locales generadas por entorno.ps1. No las copies ni las subas a git.')
    foreach ($k in $contrasenas) { $lineas += "$k=$(New-Contrasena)" }
    foreach ($k in $clavesServidor) { $lineas += "$k=$(New-Contrasena 48)" }
    foreach ($s in $servicios.Values) {
        $puerto = [Environment]::GetEnvironmentVariable($s.Variable)
        $lineas += "$($s.Variable)=$(if ($puerto) { $puerto } else { $s.Puerto })"
    }
    New-ArchivoProtegido $ArchivoClaves $lineas
}

function Add-ClaveServidor($valores) {
    $faltan = @($clavesServidor | Where-Object { -not $valores[$_] })
    if (-not $faltan) { return }
    # Editado a mano puede quedar sin salto final: la clave se pegaria a la ultima linea
    $salto = if ([IO.File]::ReadAllText($ArchivoClaves) -match '\n\z') { '' } else { "`r`n" }
    foreach ($k in $faltan) {
        # Add-Content conserva la proteccion del archivo
        Add-Content -LiteralPath $ArchivoClaves -Value "$salto$k=$(New-Contrasena 48)" -Encoding ASCII
        $salto = ''
    }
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
    $valores = Read-Clave $ArchivoClaves
    if ($contrasenas | Where-Object { -not $valores[$_] }) {
        if ($volumenes -or $valores.Count) {
            Stop-ConError 'Hay datos, pero falta infra/compose/.env o esta incompleto. Sin ese archivo no se puede entrar a ellos. Restauralo o usa borrar-datos'
        }
        New-ArchivoClave
        $valores = Read-Clave $ArchivoClaves
    }
    Add-ClaveServidor $valores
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
    # Se copia, no se monta: Docker corre en WSL2 y no ve D:\. Keycloak lo lee sin reiniciar
    # Antes se borra la copia anterior: si no, seguiria usando un archivo que ya quitaste
    & $docker exec -u 0 "$Proyecto-keycloak-1" rm -rf /opt/keycloak/themes/techstore 2>&1 | Out-Null
    & $docker cp (Join-Path $PSScriptRoot '..\keycloak\themes\techstore') "$Proyecto-keycloak-1:/opt/keycloak/themes/" 2>&1 | Out-Null
    if ($LASTEXITCODE -ne 0) { Stop-ConError 'No se pudo copiar la pagina de ingreso a Keycloak. Intentalo otra vez' }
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

if (-not $ArchivoClaves) { $ArchivoClaves = Get-RutaPrincipal 'infra\compose\.env' }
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
