# Crea el realm techstore y las cuentas ficticias de H1 en el Keycloak local (specs/005, data-model.md).
# Uso: crear-cuentas.ps1 [-Recrear]. Los demas parametros son para las pruebas. Sin tildes a proposito (PowerShell 5.1).
param(
    # Borra el realm y lo crea otra vez, por ejemplo si cambio realm-techstore.json
    [switch]$Recrear,
    [string]$ArchivoClaves,
    [string]$ArchivoCuentas
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot '..\compose\comun.ps1')

# Los nombres de las personas viven en el ERP; Keycloak solo guarda el usuario
$prefijo = '01940000-0000-7000-8000-000000000'
$cuentas = @(
    @{ Usuario = 'ana'; Id = '201'; Activa = $true }
    @{ Usuario = 'luis'; Id = '202'; Activa = $true }
    @{ Usuario = 'rocio'; Id = '203'; Activa = $true }
    @{ Usuario = 'pedro'; Id = '204'; Activa = $false }
    @{ Usuario = 'solo-keycloak'; Id = '205'; Activa = $true }
)
function Get-NombreVariable($usuario) { "TECHSTORE_$($usuario.ToUpper().Replace('-', '_'))_PASSWORD" }
$variables = @('TECHSTORE_WEB_CLIENT_SECRET') + @($cuentas | ForEach-Object { Get-NombreVariable $_.Usuario })

if (-not $ArchivoClaves) { $ArchivoClaves = Get-RutaPrincipal 'infra\compose\.env' }
if (-not $ArchivoCuentas) { $ArchivoCuentas = Get-RutaPrincipal 'infra\keycloak\.env' }
$entorno = Read-Clave $ArchivoClaves
if (-not $entorno.TECHSTORE_KEYCLOAK_ADMIN_PASSWORD) { Stop-ConError 'Falta el entorno local. Inicialo con: powershell -NoProfile -File infra/compose/entorno.ps1 iniciar' }
$url = "http://localhost:$($entorno.TECHSTORE_KEYCLOAK_PORT)"

try {
    $acceso = Invoke-RestMethod -Method Post "$url/realms/master/protocol/openid-connect/token" -TimeoutSec 30 -Body @{
        grant_type = 'password'; client_id = 'admin-cli'; username = 'admin'; password = $entorno.TECHSTORE_KEYCLOAK_ADMIN_PASSWORD
    }
} catch { Stop-ConError "No se pudo entrar a Keycloak en $url. Revisa el entorno con: powershell -NoProfile -File infra/compose/entorno.ps1 estado" }
$cabecera = @{ Authorization = "Bearer $($acceso.access_token)" }

$realms = Invoke-RestMethod "$url/admin/realms?briefRepresentation=true" -Headers $cabecera
$existe = @($realms | ForEach-Object { $_.realm }) -contains 'techstore'
$secretos = Read-Clave $ArchivoCuentas
if ($variables | Where-Object { -not $secretos[$_] }) {
    if ($existe -and -not $Recrear) { Stop-ConError "Las cuentas ya existen, pero falta $ArchivoCuentas o esta incompleto. Crealas otra vez con -Recrear" }
    $lineas = @('# Cuentas ficticias generadas por crear-cuentas.ps1. No las copies ni las subas a git.')
    foreach ($v in $variables) { $lineas += "$v=$(New-Contrasena $(if ($v -like '*_SECRET') { 32 } else { 16 }))" }
    New-ArchivoProtegido $ArchivoCuentas $lineas
    $secretos = Read-Clave $ArchivoCuentas
}

if ($existe -and $Recrear) {
    Invoke-RestMethod -Method Delete "$url/admin/realms/techstore" -Headers $cabecera | Out-Null
    $existe = $false
}
if (-not $existe) {
    $realm = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'realm-techstore.json') | ConvertFrom-Json
    $realm.clients | Where-Object { $_.clientId -eq 'techstore-web' } |
        Add-Member -NotePropertyName secret -NotePropertyValue $secretos.TECHSTORE_WEB_CLIENT_SECRET
    # Los usuarios van con el realm: la API que crea usuarios sueltos no respeta su identificador
    $realm | Add-Member -NotePropertyName users -NotePropertyValue @($cuentas | ForEach-Object {
            @{
                id = "$prefijo$($_.Id)"; username = $_.Usuario; enabled = $_.Activa
                credentials = @(@{ type = 'password'; value = $secretos[(Get-NombreVariable $_.Usuario)]; temporary = $false })
            }
        })
    $cuerpo = [Text.Encoding]::UTF8.GetBytes(($realm | ConvertTo-Json -Depth 20))
    Invoke-RestMethod -Method Post "$url/admin/realms" -Headers $cabecera -ContentType 'application/json' -Body $cuerpo | Out-Null
}
# Keycloak crea estas paginas solo y no deja declararlas en el realm. Mi cuenta estara en el ERP (RF-SEC-21)
foreach ($nombre in 'account', 'account-console') {
    $cliente = @(Invoke-RestMethod "$url/admin/realms/techstore/clients?clientId=$nombre" -Headers $cabecera)[0]
    if ($cliente.enabled) {
        Invoke-RestMethod -Method Put "$url/admin/realms/techstore/clients/$($cliente.id)" -Headers $cabecera -ContentType 'application/json' -Body (@{ clientId = $nombre; enabled = $false } | ConvertTo-Json) | Out-Null
    }
}

$guardadas = Invoke-RestMethod "$url/admin/realms/techstore/users?max=100" -Headers $cabecera
foreach ($c in $cuentas) {
    if (-not ($guardadas | Where-Object { $_.username -eq $c.Usuario -and $_.id -eq "$prefijo$($c.Id)" })) {
        Stop-ConError "La cuenta $($c.Usuario) falta o tiene otro identificador. Crealas otra vez con -Recrear"
    }
}
Write-Host "Listo. Cuentas: $(($cuentas | ForEach-Object { $_.Usuario }) -join ', '). Contrasenas en $ArchivoCuentas"
exit 0
