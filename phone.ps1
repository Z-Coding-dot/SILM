param(
 [Parameter(Mandatory=$true)][ValidateSet("all","backend","api","expo","codes","worker","reverb")][string]$Service,
 [string]$Address
)
$ErrorActionPreference='Stop'
if ($Service -eq 'codes') {
    # Only show future local mail codes, never send them to the phone over an API.
    Get-Content -LiteralPath "$PSScriptRoot\backend\storage\logs\laravel.log" -Tail 0 -Wait |
        Select-String -Pattern 'Your code is [0-9]{6}'
    return
}
if ($Service -eq 'worker' -and $Address) { $env:REVERB_HOST=$Address }
if ($Service -eq 'worker') {
    Set-Location "$PSScriptRoot\backend"
    $env:Path="$env:TEMP\silm-php84;$env:TEMP\silm-ffmpeg\ffmpeg-9.1-essentials_build\bin;$env:Path"
    $env:APP_ENV='local'
    $env:DB_DATABASE='silm'
    $env:DB_PORT='5432'
    $env:DB_SCHEMA='public'
    $env:DB_QUEUE_RETRY_AFTER='720'
    php artisan queue:work database --queue=video,default --timeout=600 --tries=2
    return
}
if (!$Address) {
    $Address=(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
        Sort-Object { $_.InterfaceAlias -ne 'Wi-Fi' } | Select-Object -First 1).IPv4Address.IPAddress
}
if ($Address -notmatch '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -or !([ipaddress]::TryParse($Address,[ref]$null))) {
    throw 'Provide the private Wi-Fi IPv4 address using -Address.'
}
if ($Service -in 'all','backend') {
    $env:Path="$env:TEMP\silm-php84;$env:TEMP\silm-ffmpeg\ffmpeg-9.1-essentials_build\bin;$env:Path"
    foreach ($tool in 'php','ffmpeg','ffprobe') {
        if (!(Get-Command $tool -ErrorAction SilentlyContinue)) { throw "$tool is missing from PATH." }
    }
    php -r "exit(extension_loaded('gd') && function_exists('imagewebp') && extension_loaded('pdo_pgsql') ? 0 : 1);"
    if ($LASTEXITCODE -ne 0) { throw 'Enable PHP GD with WebP and pdo_pgsql before starting Karaktar.' }
    $listeners = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners()
    foreach ($port in 8001,8080) {
        if ($listeners.Port -contains $port) { throw "Port $port is busy. Stop the old Karaktar server before restarting." }
    }
    if ($listeners.Port -notcontains 5432) { throw 'Start PostgreSQL on port 5432 before starting Karaktar.' }
    $services = @()
    try {
        foreach ($part in 'api','reverb','worker') {
            $services += Start-Job -ScriptBlock {
                param($scriptPath,$component,$lan)
                & $scriptPath -Service $component -Address $lan
                if ($LASTEXITCODE -ne 0) { throw "$component exited with code $LASTEXITCODE." }
            } -ArgumentList $PSCommandPath,$part,$Address
        }
        Start-Sleep -Seconds 3
        foreach ($job in $services) {
            Receive-Job -Job $job -ErrorAction Continue
            if ($job.State -ne 'Running') { throw 'A backend service exited. Check PostgreSQL and ports 8001 and 8080.' }
        }
        Write-Host "Karaktar API http://$($Address):8001 with Reverb and video worker. Ctrl+C stops this session."
        if ($Service -eq 'all') { & $PSCommandPath expo -Address $Address }
        else {
            while ($true) {
                foreach ($job in $services) {
                    Receive-Job -Job $job -ErrorAction Continue
                    if ($job.State -ne 'Running') { throw 'A backend service exited.' }
                }
                Start-Sleep -Seconds 1
            }
        }
    } finally {
        foreach ($job in $services) { Stop-Job -Job $job; Remove-Job -Job $job }
    }
    return
}
$env:REVERB_HOST=$Address
$env:REVERB_ALLOWED_ORIGINS="localhost,$Address"
if ($Service -eq 'reverb') {
    Set-Location "$PSScriptRoot\backend"
    $env:Path="$env:TEMP\silm-php84;$env:Path"
    php artisan reverb:start --host=$Address --port=8080
    return
}
$api="http://${Address}:8001"
if ($Service -eq 'api') {
    Set-Location "$PSScriptRoot\backend"
    if(Test-Path "$env:TEMP\silm-php84\php.exe") { $env:Path="$env:TEMP\silm-php84;$env:Path" }
    $env:APP_ENV='local'
    $env:DB_DATABASE='silm'
    $env:DB_PORT='5432'
    $env:DB_SCHEMA='public'
    $env:APP_URL=$api
    $env:CORS_ALLOWED_ORIGINS="http://localhost:8082,http://${Address}:8082"
    php -d memory_limit=512M -d max_input_time=300 -d upload_max_filesize=150M -d post_max_size=160M -S "${Address}:8001" -t public public/index.php
} else {
    Set-Location "$PSScriptRoot\mobile"
    $env:EXPO_PUBLIC_API_URL="$api/api/v1"
    $env:REACT_NATIVE_PACKAGER_HOSTNAME=$Address
    npx.cmd expo start --go --lan --port 8082
}
