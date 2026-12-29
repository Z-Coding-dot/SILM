# Development and deployment status

## Phone development on this Windows PC

Use the dedicated silm database on PostgreSQL port 5432. Automated tests use silm_test on 55439 with DB_SCHEMA=qa in .env.testing. Its public schema contains the original registrations from the retired preview. Preserve that schema. Never run migrate:fresh against this database. In pgAdmin refresh Databases, then open silm → Schemas → public → Tables. The initial migration installed 53 tables. A fresh database has no users.

From the repository root run each command in its own PowerShell terminal on a trusted private network. Stop any previous instances on those ports before restarting.

PowerShell script execution is restricted on this PC. From the repository root use the commands below, replacing the example address if Wi-Fi changes. The helper phone.ps1 provides the same api, expo, worker, reverb and codes modes on machines that permit local scripts.

    # Terminal 1
    cd backend
    $env:Path="$env:TEMP\silm-php84;$env:Path"
    $env:APP_ENV="local"
    $env:DB_DATABASE="silm"
    $env:DB_PORT="5432"
    $env:DB_SCHEMA="public"
    $env:APP_URL="http://192.168.100.46:8001"
    php -d upload_max_filesize=150M -d post_max_size=160M -S 192.168.100.46:8001 -t public public/index.php

    # Terminal 2
    cd mobile
    $env:EXPO_PUBLIC_API_URL="http://192.168.100.46:8001/api/v1"
    npx.cmd expo start --go --lan --port 8082

    # Terminal 3
    Get-Content .\backend\storage\logs\laravel.log -Tail 0 -Wait | Select-String 'Your code is [0-9]{6}'

    # Terminal 4 for development uploads and cleanup
    cd backend
    $env:Path="$env:TEMP\silm-php84;$env:TEMP\silm-ffmpeg\ffmpeg-9.1-essentials_build\bin;$env:Path"
    $env:APP_ENV="local"
    $env:DB_QUEUE_RETRY_AFTER="720"
    php artisan queue:work database --queue=video,default --timeout=600 --tries=2

    # Terminal 5 for private realtime channels
    cd backend
    $env:Path="$env:TEMP\silm-php84;$env:Path"
    php artisan reverb:start --host=192.168.100.46 --port=8080

Use matching REVERB_HOST, REVERB_PORT, REVERB_SCHEME, REVERB_ALLOWED_ORIGINS and BROADCAST_CONNECTION=reverb in the backend environment. When Wi-Fi changes, update these and APP_URL, then restart the worker, API and socket server. The phone reads the public key from the authenticated /me/realtime endpoint. Set EXPO_PUBLIC_REVERB_URL for a separate socket origin. Never place the app secret on the phone.

Laravel uses 8001, Expo Go uses 8082. Test http://<PC-IP>:8001/api/v1/health on the phone. Ignore old Expo links to port 8081. Scan the 8082 QR code and choose Continue with email. Existing users can sign in with their original password. Unverified accounts receive a fresh challenge on sign-in. Test sessions and codes do not transfer. Local MAIL_MAILER=log sends no email. The codes terminal shows future codes on this PC. Keep those private. Use disposable credentials over development HTTP.

The local configuration uses a file cache, database queues, private local media and local Reverb broadcasts. Background jobs need a separate worker. Production requires separate configuration.

## Fresh environment

No deployment has been performed. Use PHP 8.4 with PDO PostgreSQL, GD with WebP, intl, mbstring, fileinfo, sodium, OpenSSL, curl and zip. Use Composer 2, PostgreSQL and Redis. Run in backend. Copy the example only on a fresh checkout.

    composer install
    cp .env.example .env
    php artisan key:generate

Create a dedicated PostgreSQL database and role with schema privileges. Fill DB_HOST, DB_PORT, DB_DATABASE, DB_USERNAME and DB_PASSWORD. Configure Redis host, password and port, a private S3-compatible bucket, AWS endpoint, region and credentials, and SMTP. Never use log mail for live codes. Set explicit web origins. Provide matching Reverb app ID, key, secret, hostname, scheme, port and allowed origins. No hosted services are provisioned.

    php artisan migrate
    php artisan serve
    php artisan queue:work redis
    php artisan reverb:start

Each long-running command needs its own process. Filament is at /admin. Do not grant admin through registration. Use comma-separated GOOGLE_CLIENT_IDS and APPLE_CLIENT_IDS only for applications controlled by SILM. Blank lists disable the provider. No paid enrollment was initiated. OAuth apps, Apple capability and platform callbacks still need provider configuration.

For QA create a dedicated qa schema owned by the test role in silm_test and set DB_SCHEMA=qa. Use a separate .env.testing with APP_ENV=testing and DB_DATABASE=silm_test. Generate an independent key, configure PostgreSQL and ensure OpenSSL has a valid openssl.cnf. Do not point tests at a live database.

    php artisan key:generate --env=testing
    php artisan migrate --env=testing
    php artisan test

On this Windows workspace portable PHP is in %TEMP%\silm-php84 and Composer is %TEMP%\silm-composer.phar. The disposable QA cluster is %TEMP%\silm-pg-qa on loopback port 55439. Temporary directories may be cleared. The normal .env is separate. For Expo run npm ci and npm run typecheck from mobile. Expo reads EXPO_PUBLIC_API_URL at bundle time. Use a device-reachable URL ending in /api/v1. Release builds require HTTPS.

Before deployment complete the inventory, test restore and rollback, configure secrets outside source control, disable debug, restrict the web root to public, terminate HTTPS and WSS, protect private objects and verify mail delivery. Install locked production dependencies, publish Filament assets, back up PostgreSQL, migrate, cache configuration, supervise workers and Reverb, schedule maintenance and verify health, authorization, queues and monitoring.

## Worker and test requirements

Install FFmpeg with ffprobe, libx264, WebP and AAC support. Set FFMPEG_BIN and FFPROBE_BIN if outside PATH. Set upload_max_filesize to 150M and post_max_size above that. Run the video worker under an isolated low-privilege account with CPU, memory and disk quotas. Set REDIS_QUEUE_RETRY_AFTER above the worker timeout and supervise separate workers.

    php artisan queue:work redis --queue=video --timeout=600 --tries=2
    php artisan queue:work redis --queue=default

Configure EXPO_ACCESS_TOKEN on the server for push security. Expo delivery receipts need a delayed queue. Never use the synchronous queue for real push or video processing. Set Reverb allowed origins to the actual client hosts.

The test suite includes an FFmpeg boundary check and a loopback Reverb test using Node and ws from mobile/node_modules. Install the mobile packages first. On this machine the temporary FFmpeg directory is %TEMP%\silm-ffmpeg\ffmpeg-9.1-essentials_build\bin. The browser entry test uses installed Chrome and playwright-core. Start Expo on localhost:18117 with EXPO_PUBLIC_API_URL=http://127.0.0.1:18118/api/v1 and Laravel on 127.0.0.1:18118 with APP_ENV=testing, CACHE_STORE=array, SESSION_DRIVER=array and CORS_ALLOWED_ORIGINS=http://localhost:18117. Run php tests/entry-browser.php from backend. Keep test servers loopback-only.

For browser tests serve Laravel from backend using `php -S 127.0.0.1:18118 -t public tests/browser-server.php` with the testing environment above, BROADCAST_CONNECTION=null and QUEUE_CONNECTION=sync for disposable fixtures only. The router requires silm_test and maps media to a private testing directory. Run `php tests/entry-browser.php` separately with --login, --verify, --verify --signup, --privacy, --settings, --profile, --saved, --options , --home, --stories, --create and --reels. Verification tests use local SMTP on 127.0.0.1 port 18119. Configure EXPO_PUBLIC_EAS_PROJECT_ID for native notification registration.

## Identity providers

Use an HTTPS APP_URL. Register the backend callback URLs exactly, including /api/v1/auth/google/callback and /api/v1/auth/apple/callback. Configure GOOGLE_WEB_ID and GOOGLE_WEB_SECRET for a Google web client. Set APPLE_SERVICE_ID and APPLE_CLIENT_SECRET to the Apple Services ID and its current signed client secret. Rotate it before expiry. Include those IDs in GOOGLE_CLIENT_IDS and APPLE_CLIENT_IDS respectively. Only list app audiences you control. Keep all secrets in server configuration. The provider flow returns to silm://identity on installed builds with the silm scheme. Expo Go cannot claim that scheme. For web, set IDENTITY_WEB_RETURN to the exact HTTPS mobile web origin with a trailing slash. Never include query parameters. Use the same shared cache across API processes.

See [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect) and [Apple authorization](https://developer.apple.com/documentation/signinwithapplerestapi/request-an-authorization-to-the-sign-in-with-apple-server.). The local suite uses generated keys and simulated provider responses. No live accounts were linked.

## Reproducible checks

Run these from backend using the dedicated QA schema with PHP 8.4, FFmpeg and Node on PATH. Ensure storage/framework/testing exists. Stop browser test runs before the database suite. The route ledger only records method, route template, response status and test name.

    $env:SILM_ROUTE_AUDIT='1'
    [IO.File]::WriteAllText((Join-Path $pwd 'storage/framework/testing/routes.ndjson'),'')
    php artisan route:list --path=api/v1 --json | Set-Content -Encoding utf8 storage/framework/testing/api-list.json
    php artisan test
    node ../docs/routes.cjs

For browser testing use tests/browser-server.php as the PHP router on port 18118. Configure unique QA Reverb credentials on loopback port 18121 and allow localhost origins. Set SILM_BROWSER_REVERB=true in the isolated testing environment and run php artisan reverb:start --env=testing --host=127.0.0.1 --port=18121. With Metro on 18117 use php tests/entry-browser.php followed by one of --login, --verify, --settings, --privacy, --profile, --saved, --options, --home, --create, --stories, --reels, --activity, --people or --messages. Run sequentially. The fixtures depend on an otherwise empty QA schema.

