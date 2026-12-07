<#
.SYNOPSIS
  Publica en Slack (#techstore-avisos) el resumen de cierre del sprint de TechStore.

.DESCRIPTION
  Calcula el sprint por fecha (Sprint 1 empieza el lunes 04/01/2027; sprints de 14 días que cierran en viernes,
  §7.2 de docs/01-especificacion-tecnica.md), lee su objetivo de la especificación y resume los commits y etiquetas
  de git desde el inicio del sprint, en la base y en los repositorios web/ y mobile/ si están clonados (ADR-019). Envía con slack-notify.ps1 (webhook en TECHSTORE_SLACK_WEBHOOK_URL).
  Lo ejecuta la tarea programada "TechStore - resumen de sprint" cada dos viernes a las 17:00.

.EXAMPLE
  powershell -NoProfile -File tools/notify/resumen-sprint.ps1 -DryRun
  powershell -NoProfile -File tools/notify/resumen-sprint.ps1 -Sprint 5 -DryRun
#>
param(
    [int]$Sprint = 0,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$inicioSprint1 = [datetime]'2027-01-04'
$totalSprints = 33
$hoy = (Get-Date).Date

function Get-Git {
    $cmd = Get-Command git -ErrorAction SilentlyContinue
    if ($cmd) { return $cmd.Source }
    if (Test-Path 'D:\dev\git\cmd\git.exe') { return 'D:\dev\git\cmd\git.exe' }
    throw 'No se encontró git.'
}

function Get-FilaCalendario([int]$n) {
    $spec = Join-Path $root 'docs/01-especificacion-tecnica.md'
    if (-not (Test-Path $spec)) { return $null }
    foreach ($linea in [IO.File]::ReadAllLines($spec, [Text.Encoding]::UTF8)) {
        if ($linea -match "^\|\s*$n\s*\|") {
            $c = $linea.Trim('|').Split('|') | ForEach-Object { ($_ -replace '\*', '').Trim() }
            return [pscustomobject]@{ Objetivo = $c[2]; Entregables = $c[3] }
        }
    }
    return $null
}

if ($Sprint -le 0) {
    $dias = ($hoy - $inicioSprint1).Days
    if ($dias -lt 0) { $Sprint = 0 } else { $Sprint = [math]::Floor($dias / 14) + 1 }
}
if ($Sprint -gt $totalSprints) { exit 0 }

if ($Sprint -eq 0) {
    $desde = $null
    $titulo = 'Avance de la preparación (antes del Sprint 1)'
    $rango = "hasta el $($hoy.ToString('dd/MM/yyyy'))"
} else {
    $desde = $inicioSprint1.AddDays(($Sprint - 1) * 14)
    $hasta = $desde.AddDays(11)
    $titulo = "Cierre del Sprint $Sprint"
    $rango = "$($desde.ToString('dd/MM')) – $($hasta.ToString('dd/MM/yyyy'))"
}

$git = Get-Git
# Sin su propio .git, git leería la base otra vez y contaría doble.
$repos = @([pscustomobject]@{ Ruta = $root; Prefijo = '' })
foreach ($nombre in 'web', 'mobile') {
    $ruta = Join-Path $root $nombre
    if (Test-Path (Join-Path $ruta '.git')) { $repos += [pscustomobject]@{ Ruta = $ruta; Prefijo = "$nombre " } }
}
$argsLog = @('log', '--no-merges', '--pretty=format:%ct %s')
if ($desde) {
    $argsLog += "--since=$($desde.ToString('yyyy-MM-dd')) 00:00"
    $argsLog += "--until=$($hasta.AddDays(2).ToString('yyyy-MM-dd')) 23:59"
}
# Del más reciente al más antiguo entre los tres repositorios.
$registros = @(foreach ($repo in $repos) { & $git -C $repo.Ruta @argsLog 2>$null | Where-Object { $_ } })
$commits = @($registros | Sort-Object { [long]($_ -split ' ', 2)[0] } -Descending | ForEach-Object { ($_ -split ' ', 2)[1] })

$tipos = [ordered]@{}
foreach ($c in $commits) {
    $t = if ($c -match '^(\w+)(\(.+?\))?!?:') { $Matches[1] } else { 'otros' }
    if ($tipos.Contains($t)) { $tipos[$t]++ } else { $tipos[$t] = 1 }
}
$desglose = ($tipos.GetEnumerator() | ForEach-Object { "$($_.Key) $($_.Value)" }) -join ', '

$argsTag = @('for-each-ref', 'refs/tags', '--format=%(refname:short)|%(creatordate:short)')
$etiquetas = @(foreach ($repo in $repos) {
    & $git -C $repo.Ruta @argsTag 2>$null | Where-Object { $_ } | ForEach-Object {
        $p = $_.Split('|')
        if (-not $desde -or ([datetime]$p[1] -ge $desde -and [datetime]$p[1] -le $hasta.AddDays(2))) { $repo.Prefijo + $p[0] }
    }
})

$destacados = @($commits | Where-Object { $_ -match '^(feat|fix)' } | Select-Object -First 8)

$lineas = @("*$titulo* ($rango)")
if ($Sprint -gt 0) {
    $fila = Get-FilaCalendario $Sprint
    if ($fila) { $lineas += "Objetivo: $($fila.Objetivo)" }
}
if ($commits.Count -gt 0) {
    $lineas += "Commits: $($commits.Count) ($desglose)"
} else {
    $lineas += 'Commits: ninguno en este periodo.'
}
$lineas += 'Versiones: ' + $(if ($etiquetas.Count) { $etiquetas -join ', ' } else { 'ninguna nueva' })
if ($destacados.Count) {
    $lineas += 'Destacados:'
    $lineas += $destacados | ForEach-Object { "• $_" }
}
$siguiente = $Sprint + 1
if ($siguiente -le $totalSprints) {
    $filaSig = Get-FilaCalendario $siguiente
    $inicioSig = $inicioSprint1.AddDays(($siguiente - 1) * 14).ToString('dd/MM/yyyy')
    $obj = if ($filaSig) { ": $($filaSig.Objetivo)" } else { '' }
    $lineas += "Siguiente: Sprint $siguiente$obj (inicia el $inicioSig)."
}
$lineas += 'Pendientes y riesgos: revisar el tablero del sprint y la Review.'

$texto = $lineas -join "`n"
$notify = Join-Path $PSScriptRoot 'slack-notify.ps1'
if ($DryRun) {
    & $notify -Event Sprint -Text $texto -DryRun
} else {
    & $notify -Event Sprint -Text $texto
}
