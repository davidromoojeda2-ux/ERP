# Crea el realm techstore y las cuentas ficticias de H1 y CU-19 en el Keycloak local (specs/005 y 007).
# Uso: crear-cuentas.ps1 [-Recrear | -VerClaveCelular]. Para staging: infra/dokploy/README.md. Sin tildes a proposito (PowerShell 5.1).
param(
    # Borra el realm y lo crea otra vez, por ejemplo si cambio realm-techstore.json
    [switch]$Recrear,
    # Muestra la clave de elena para una app de codigos y termina
    [switch]$VerClaveCelular,
    # Otra web, por ejemplo la de staging
    [ValidatePattern('^https://[a-z0-9.-]+$')][string]$UrlWeb,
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
    # Accesos delicados (CU-19-E33 y E34): Elena ya conecto su celular; Beatriz lo conecta al entrar
    @{ Usuario = 'elena'; Id = '206'; Activa = $true; Delicada = $true; Celular = 'TECHSTORE_ELENA_OTP_SECRET' }
    @{ Usuario = 'beatriz'; Id = '207'; Activa = $true; Delicada = $true }
)
function Get-NombreVariable($usuario) { "TECHSTORE_$($usuario.ToUpper().Replace('-', '_'))_PASSWORD" }
$variables = @('TECHSTORE_WEB_CLIENT_SECRET') + @($cuentas | ForEach-Object { Get-NombreVariable $_.Usuario }) +
    @($cuentas | Where-Object { $_.Celular } | ForEach-Object { $_.Celular })

# Como la pide una app de codigos: base32 de los bytes que guarda Keycloak
function ConvertTo-Base32([string]$texto) {
    $bits = -join ([Text.Encoding]::ASCII.GetBytes($texto) | ForEach-Object { [Convert]::ToString($_, 2).PadLeft(8, '0') })
    -join ([regex]::Matches($bits, '.{5}') | ForEach-Object { 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'[[Convert]::ToInt32($_.Value, 2)] })
}

# Sin esto, staging quedaria con las claves locales, o las locales con las de staging
if ($UrlWeb -and -not ($ArchivoClaves -and $ArchivoCuentas)) { Stop-ConError 'Con -UrlWeb indica tambien -ArchivoClaves y -ArchivoCuentas, fuera del proyecto' }
if (-not $ArchivoClaves) { $ArchivoClaves = Get-RutaPrincipal 'infra\compose\.env' }
if (-not $ArchivoCuentas) { $ArchivoCuentas = Get-RutaPrincipal 'infra\keycloak\.env' }
if ($VerClaveCelular) {
    $clave = (Read-Clave $ArchivoCuentas).TECHSTORE_ELENA_OTP_SECRET
    if (-not $clave) { Stop-ConError 'Primero crea las cuentas con crear-cuentas.ps1' }
    Write-Host "Clave de elena (por tiempo, 6 numeros): $(ConvertTo-Base32 $clave)"
    exit 0
}
$entorno = Read-Clave $ArchivoClaves
if (-not $entorno.TECHSTORE_KEYCLOAK_ADMIN_PASSWORD -or -not $entorno.TECHSTORE_KEYCLOAK_ADMIN_SECRET) { Stop-ConError 'Falta el entorno local. Inicialo con: powershell -NoProfile -File infra/compose/entorno.ps1 iniciar' }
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
    # Las que ya existian se conservan: al sumar una cuenta, las demas personas siguen entrando igual
    foreach ($v in $variables) {
        $largo = if ($v -like '*_OTP_SECRET') { 20 } elseif ($v -like '*_SECRET') { 32 } else { 16 }
        $lineas += "$v=$(if ($secretos[$v]) { $secretos[$v] } else { New-Contrasena $largo })"
    }
    New-ArchivoProtegido $ArchivoCuentas $lineas
    $secretos = Read-Clave $ArchivoCuentas
}

if ($existe -and $Recrear) {
    Invoke-RestMethod -Method Delete "$url/admin/realms/techstore" -Headers $cabecera | Out-Null
    $existe = $false
}
if (-not $existe) {
    $texto = Get-Content -Raw -Encoding UTF8 (Join-Path $PSScriptRoot 'realm-techstore.json')
    if ($UrlWeb) { $texto = $texto.Replace('http://localhost:4200', $UrlWeb) }
    $realm = $texto | ConvertFrom-Json
    $clavesCliente = @{ 'techstore-web' = $secretos.TECHSTORE_WEB_CLIENT_SECRET; 'techstore-identity' = $entorno.TECHSTORE_KEYCLOAK_ADMIN_SECRET }
    foreach ($cliente in ($realm.clients | Where-Object { $clavesCliente[$_.clientId] })) {
        $cliente | Add-Member -NotePropertyName secret -NotePropertyValue $clavesCliente[$cliente.clientId]
    }
    # Van con el realm: la API que crea usuarios sueltos no respeta su identificador. El realm ya trae la cuenta de servicio
    $realm.users = @($realm.users) + @($cuentas | ForEach-Object {
            $credenciales = @(@{ type = 'password'; value = $secretos[(Get-NombreVariable $_.Usuario)]; temporary = $false })
            if ($_.Celular) {
                $credenciales += @{
                    # 01/01/2026: conectado hace tiempo, no en este ingreso
                    type = 'otp'; userLabel = 'Celular'; createdDate = 1767225600000
                    secretData = (@{ value = $secretos[$_.Celular] } | ConvertTo-Json -Compress)
                    credentialData = (@{ subType = 'totp'; algorithm = 'HmacSHA1'; digits = 6; period = 30; counter = 0 } | ConvertTo-Json -Compress)
                }
            }
            @{
                id = "$prefijo$($_.Id)"; username = $_.Usuario; enabled = $_.Activa; credentials = $credenciales
                groups = @(if ($_.Delicada) { '/codigo-celular' })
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
Write-Host "Para entrar como elena agrega a tu app de codigos la clave que muestra: crear-cuentas.ps1 -VerClaveCelular"
exit 0
