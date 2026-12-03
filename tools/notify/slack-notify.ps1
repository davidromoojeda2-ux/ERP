<#
.SYNOPSIS
  Publica un aviso de TechStore en Slack (#techstore-avisos) mediante un webhook entrante.

.DESCRIPTION
  Lo usan los hooks de Claude Code (Notification y Stop), los agentes y quien quiera avisar a mano.
  Lee el webhook de la variable de entorno TECHSTORE_SLACK_WEBHOOK_URL; nunca lo guardes en el repo.
  Si la variable no existe, sale sin error para no bloquear el trabajo.
  Si recibe por stdin el JSON de un hook, arma el mensaje con sus campos.

.EXAMPLE
  powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "CI falló dos veces en feat/CU-17"
#>
param(
    [string]$Event = 'Manual',
    [string]$Text = '',
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

function Get-HookPayload {
    if (-not [Console]::IsInputRedirected) { return $null }
    try {
        [Console]::InputEncoding = [System.Text.Encoding]::UTF8
        $raw = [Console]::In.ReadToEnd()
        if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
        return $raw | ConvertFrom-Json
    } catch {
        return $null
    }
}

function Limit-Text([string]$s, [int]$max) {
    if ([string]::IsNullOrEmpty($s)) { return '' }
    $s = $s.Trim()
    if ($s.Length -le $max) { return $s }
    return $s.Substring(0, $max) + '…'
}

$payload = Get-HookPayload
$proyecto = 'TechStore'
if ($payload -and $payload.cwd) { $proyecto = "TechStore ($(Split-Path -Leaf $payload.cwd))" }

switch ($Event) {
    'Notification' {
        $detalle = if ($payload -and $payload.message) { $payload.message } else { 'Claude necesita tu atención.' }
        $mensaje = ":bell: *$proyecto*: $detalle"
    }
    'Stop' {
        $resumen = ''
        if ($payload -and $payload.last_assistant_message) {
            $resumen = Limit-Text ([string]$payload.last_assistant_message) 500
        }
        $mensaje = ":white_check_mark: *$proyecto*: Claude terminó un turno."
        if ($resumen) { $mensaje += "`n>$($resumen -replace "`r?`n", "`n>")" }
    }
    'Sprint' {
        if ([string]::IsNullOrWhiteSpace($Text)) { throw 'Falta -Text con el resumen del sprint.' }
        $mensaje = ":checkered_flag: *$proyecto*: $Text"
    }
    default {
        if ([string]::IsNullOrWhiteSpace($Text)) { throw 'Falta -Text para un aviso manual.' }
        $mensaje = ":information_source: *$proyecto*: $Text"
    }
}
if ($Text -and $Event -in @('Notification', 'Stop')) { $mensaje += "`n$Text" }

$body = @{ text = $mensaje } | ConvertTo-Json -Compress

if ($DryRun) {
    Write-Output $body
    exit 0
}

$webhook = $env:TECHSTORE_SLACK_WEBHOOK_URL
if ([string]::IsNullOrWhiteSpace($webhook)) {
    $webhook = [Environment]::GetEnvironmentVariable('TECHSTORE_SLACK_WEBHOOK_URL', 'User')
}
if ([string]::IsNullOrWhiteSpace($webhook)) { exit 0 }
if ($webhook -notmatch '^https://hooks\.slack\.com/') { exit 0 }

try {
    $bytes = [System.Text.Encoding]::UTF8.GetBytes($body)
    Invoke-RestMethod -Uri $webhook -Method Post -ContentType 'application/json; charset=utf-8' -Body $bytes -TimeoutSec 10 | Out-Null
} catch {
    # Un aviso que falla no debe detener el trabajo.
    exit 0
}
exit 0
