# Uso: docker-wsl.ps1 iniciar | estado | probar | detener
param([ValidateSet('iniciar','estado','probar','detener')][string]$Accion = 'estado')
$distro = 'techstore-docker'
$env:WSL_UTF8 = '1'
$env:DOCKER_HOST = 'tcp://localhost:2376'; $env:DOCKER_TLS_VERIFY = '1'
$env:DOCKER_CERT_PATH = 'D:\dev\docker\certs'; $env:DOCKER_CONFIG = 'D:\dev\docker\config'
$docker = 'D:\dev\docker\bin\docker.exe'
function Test-Motor {
    $c = New-Object Net.Sockets.TcpClient
    try { $c.Connect('127.0.0.1', 2376) } catch { return $false } finally { $c.Close() }
    & $docker version --format '{{.Server.Version}}' | Out-Null
    return ($LASTEXITCODE -eq 0)
}
function Start-Motor {
    # WSL se apaga si no hay un proceso abierto; este lo mantiene encendido, aunque Docker ya responda
    $vivo = Get-CimInstance Win32_Process -Filter "Name='wsl.exe'" | Where-Object { $_.CommandLine -like "*$distro*sleep infinity*" }
    if ($vivo -and (Test-Motor)) { return }
    if (-not $vivo) { Start-Process wsl.exe -ArgumentList "-d $distro -u root --exec sleep infinity" -WindowStyle Hidden }
    foreach ($i in 1..30) { Start-Sleep 2; if (Test-Motor) { return } }
    Write-Host 'ERROR: Docker no respondio en 60 segundos'; exit 1
}
switch ($Accion) {
    'iniciar' { Start-Motor; Write-Host 'Docker: ENCENDIDO' }
    'estado'  { if (Test-Motor) { Write-Host 'Docker: ENCENDIDO'; & $docker ps } else { Write-Host 'Docker: APAGADO'; exit 1 } }
    'detener' { wsl.exe --terminate $distro | Out-Null; Write-Host 'Docker: APAGADO' }
    'probar'  {
        Start-Motor
        & $docker run --rm hello-world; if ($LASTEXITCODE -ne 0) { exit 1 }
        & 'D:\dev\maven\apache-maven-3.10.2\bin\mvn.cmd' -B -q -f "$PSScriptRoot\prueba\pom.xml" test
        if ($LASTEXITCODE -ne 0) { Write-Host 'PRUEBA FALLIDA'; exit 1 }
        Write-Host 'PRUEBA CORRECTA: Docker y Testcontainers con PostgreSQL funcionan'
    }
}
