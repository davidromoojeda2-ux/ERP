# Funciones de entorno.ps1 e infra/keycloak/crear-cuentas.ps1. Sin tildes a proposito (PowerShell 5.1).

function Stop-ConError($mensaje) { Write-Host "ERROR: $mensaje"; exit 1 }

function Get-Programa($nombre, $alterno) {
    $c = Get-Command $nombre -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) { $c.Source } else { $alterno }
}

# El entorno es uno por equipo: las claves van en la carpeta principal, no en cada worktree
function Get-RutaPrincipal($relativa) {
    $git = Get-Programa 'git.exe' 'D:\dev\git\cmd\git.exe'
    $comun = & $git -C $PSScriptRoot rev-parse --path-format=absolute --git-common-dir
    if ($LASTEXITCODE -ne 0 -or -not $comun) { Stop-ConError 'No se encontro el repositorio de git de esta carpeta' }
    Join-Path (Split-Path $comun -Parent) $relativa
}

function Read-Clave($archivo) {
    $valores = @{}
    if (Test-Path -LiteralPath $archivo) {
        foreach ($l in (Get-Content -LiteralPath $archivo)) { if ($l -match '^(\w+)=(.+)$') { $valores[$Matches[1]] = $Matches[2].Trim() } }
    }
    $valores
}

function New-Contrasena([int]$largo = 32) {
    $letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
    $azar = [Security.Cryptography.RandomNumberGenerator]::Create()
    $texto = ''; $b = New-Object byte[] 1
    # 248 = 62 * 4: descartar el resto evita que unas letras salgan mas que otras
    while ($texto.Length -lt $largo) { $azar.GetBytes($b); if ($b[0] -lt 248) { $texto += $letras[$b[0] % 62] } }
    $azar.Dispose()
    $texto
}

function New-ArchivoProtegido($archivo, [string[]]$lineas) {
    New-Item -ItemType Directory -Force (Split-Path $archivo -Parent) | Out-Null
    # Primero se protege vacio y despues se escribe
    Set-Content -LiteralPath $archivo -Value $null
    $persona = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    icacls.exe $archivo /inheritance:r /grant:r "*${persona}:F" | Out-Null
    if ($LASTEXITCODE -ne 0) { Remove-Item -LiteralPath $archivo; Stop-ConError "No se pudo proteger $archivo" }
    Set-Content -LiteralPath $archivo -Value $lineas -Encoding ASCII
}
