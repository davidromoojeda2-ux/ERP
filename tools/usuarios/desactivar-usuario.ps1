# Desactiva una cuenta ficticia de H1 en el ERP y en Keycloak (specs/005, research R3). Solo local y staging:
# todavia no hay auditoria. Se retira cuando CU-19 traiga la pantalla. Sin tildes a proposito (PowerShell 5.1).
# Uso: desactivar-usuario.ps1 -Usuario ana
param(
    [Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]+$')][string]$Usuario,
    [string]$Entorno = 'local',
    # En staging: archivo con TECHSTORE_KEYCLOAK_URL y TECHSTORE_KEYCLOAK_ADMIN_PASSWORD
    [string]$ArchivoClaves,
    [string]$Contenedor,
    [string]$ServidorDocker
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\..\infra\compose\comun.ps1')

if ($Entorno -cnotin 'local', 'staging') { Stop-ConError 'Este comando solo funciona en local o staging' }
if ($Entorno -eq 'local') {
    if (-not $ArchivoClaves) { $ArchivoClaves = Get-RutaPrincipal 'infra\compose\.env' }
    if (-not $Contenedor) { $Contenedor = 'techstore-local-postgres-1' }
    if (-not $ServidorDocker) { $ServidorDocker = 'tcp://localhost:2376' }
} elseif (-not ($ArchivoClaves -and $Contenedor -and $ServidorDocker)) {
    Stop-ConError 'En staging indica -ArchivoClaves, -Contenedor y -ServidorDocker'
}
$claves = Read-Clave $ArchivoClaves
$url = if ($Entorno -eq 'local') { "http://localhost:$($claves.TECHSTORE_KEYCLOAK_PORT)" } else { $claves.TECHSTORE_KEYCLOAK_URL }
if (-not $url -or -not $claves.TECHSTORE_KEYCLOAK_ADMIN_PASSWORD) { Stop-ConError "Falta $ArchivoClaves o esta incompleto" }
# La clave del administrador viaja a esta direccion
if ($url -notmatch '^(https://|http://localhost[:/])') { Stop-ConError 'TECHSTORE_KEYCLOAK_URL debe empezar con https://' }

$conexion = @{ DOCKER_HOST = $ServidorDocker }
if ($ServidorDocker -eq 'tcp://localhost:2376') {
    $local = @{ DOCKER_TLS_VERIFY = '1'; DOCKER_CERT_PATH = 'D:\dev\docker\certs'; DOCKER_CONFIG = 'D:\dev\docker\config' }
    foreach ($k in $local.Keys) { if (-not (Test-Path "env:$k")) { $conexion[$k] = $local[$k] } }
}
$docker = Get-Programa 'docker.exe' 'D:\dev\docker\bin\docker.exe'

function Invoke-Sql($sub, $sql) {
    # La consola que llama queda como estaba: si no, sus siguientes docker irian a staging
    $antes = @{}
    foreach ($k in $conexion.Keys) { $antes[$k] = [Environment]::GetEnvironmentVariable($k) }
    try {
        foreach ($k in $conexion.Keys) { [Environment]::SetEnvironmentVariable($k, $conexion[$k]) }
        $salida = $sql | & $docker exec -i $Contenedor psql -h 127.0.0.1 -U techstore -d techstore -qtA -v ON_ERROR_STOP=1 -v "sub=$sub"
    } finally {
        foreach ($k in $antes.Keys) { [Environment]::SetEnvironmentVariable($k, $antes[$k]) }
    }
    if ($LASTEXITCODE -ne 0) { Stop-ConError "No se pudo usar la base de datos en $Contenedor. No se cambio Keycloak" }
    "$salida".Trim()
}

try {
    $acceso = Invoke-RestMethod -Method Post "$url/realms/master/protocol/openid-connect/token" -TimeoutSec 30 -Body @{
        grant_type = 'password'; client_id = 'admin-cli'; username = 'admin'; password = $claves.TECHSTORE_KEYCLOAK_ADMIN_PASSWORD
    }
} catch { Stop-ConError "No se pudo entrar a Keycloak en $url" }
$cabecera = @{ Authorization = "Bearer $($acceso.access_token)" }
$cuenta = Invoke-RestMethod "$url/admin/realms/techstore/users?exact=true&username=$Usuario" -Headers $cabecera -TimeoutSec 30 | Select-Object -First 1
if (-not $cuenta) { Stop-ConError "No existe la cuenta $Usuario" }
# data-model.md: identificadores de ejemplo. Una persona de verdad nunca tiene uno
if ($cuenta.id -cnotmatch '^01940000-0000-7000-8000-000000000\d{3}$') { Stop-ConError 'Este comando solo toca las cuentas ficticias de H1' }

# Primero el ERP: corta los datos en la siguiente solicitud, aunque Keycloak falle despues
$estado = Invoke-Sql $cuenta.id @'
UPDATE identity.app_user SET status = 'INACTIVO', updated_at = now(), version = version + 1
WHERE keycloak_sub = :'sub' AND status <> 'INACTIVO';
SELECT status FROM identity.app_user WHERE keycloak_sub = :'sub';
'@
if (-not $estado) { Stop-ConError "La cuenta $Usuario no esta en el ERP: no recibe datos y no se cambio nada" }

try {
    $direccion = "$url/admin/realms/techstore/users/$($cuenta.id)"
    Invoke-RestMethod -Method Put $direccion -Headers $cabecera -ContentType 'application/json' -Body '{"enabled":false}' -TimeoutSec 30 | Out-Null
    Invoke-RestMethod -Method Post "$direccion/logout" -Headers $cabecera -TimeoutSec 30 | Out-Null
} catch { Stop-ConError "$Usuario ya no recibe datos del ERP, pero Keycloak no respondio. Repite el comando para impedir su ingreso" }
Write-Host "Listo. $Usuario ya no recibe datos ni puede ingresar en $Entorno."
exit 0
