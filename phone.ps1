param(
 [Parameter(Mandatory=$true)][ValidateSet("api","expo","codes")][string]$Service,
 [string]$Address
)
$ErrorActionPreference='Stop'
if ($Service -eq 'codes') {
    # Only show future local mail codes, never send them to the phone over an API.
    Get-Content -LiteralPath "$PSScriptRoot\backend\storage\logs\laravel.log" -Tail 0 -Wait |
        Select-String -Pattern 'Your code is [0-9]{6}'
    return
}
if (!$Address) {
    $Address=(Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -and $_.NetAdapter.Status -eq 'Up' } |
        Sort-Object { $_.InterfaceAlias -ne 'Wi-Fi' } | Select-Object -First 1).IPv4Address.IPAddress
}
if ($Address -notmatch '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)' -or !([ipaddress]::TryParse($Address,[ref]$null))) {
    throw 'Provide the private Wi-Fi IPv4 address using -Address.'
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
    php artisan serve --host=$Address --port=8001 --no-reload
} else {
    Set-Location "$PSScriptRoot\mobile"
    $env:EXPO_PUBLIC_API_URL="$api/api/v1"
    $env:REACT_NATIVE_PACKAGER_HOSTNAME=$Address
    npx.cmd expo start --go --lan --port 8082
}
