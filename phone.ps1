param(
 [Parameter(Mandatory=$true)][ValidateSet("api","expo","codes","worker","reverb")][string]$Service,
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
    php -d upload_max_filesize=150M -d post_max_size=160M -S "${Address}:8001" -t public public/index.php
} else {
    Set-Location "$PSScriptRoot\mobile"
    $env:EXPO_PUBLIC_API_URL="$api/api/v1"
    $env:REACT_NATIVE_PACKAGER_HOSTNAME=$Address
    npx.cmd expo start --go --lan --port 8082
}
