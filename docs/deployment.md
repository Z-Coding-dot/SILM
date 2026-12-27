# Development and deployment status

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

For QA use a separate .env.testing with APP_ENV=testing and DB_DATABASE=silm_test. Generate an independent key, configure PostgreSQL and ensure OpenSSL has a valid openssl.cnf. Do not point tests at a live database.

    php artisan key:generate --env=testing
    php artisan migrate --env=testing
    php artisan test

On this Windows workspace portable PHP is in %TEMP%\silm-php84 and Composer is %TEMP%\silm-composer.phar. The disposable QA cluster is %TEMP%\silm-pg-qa on loopback port 55439. Temporary directories may be cleared. The normal .env is separate. For Expo run npm ci and npm run typecheck from mobile. The planned EXPO_PUBLIC_API_URL must point at a device-reachable HTTPS host ending in /api/v1. The preview does not read it yet.

Before deployment complete the inventory, test restore and rollback, configure secrets outside source control, disable debug, restrict the web root to public, terminate HTTPS and WSS, protect private objects and verify mail delivery. Install locked production dependencies, publish Filament assets, back up PostgreSQL, migrate, cache configuration, supervise workers and Reverb, schedule maintenance and verify health, authorization, queues and monitoring.

## Worker and test requirements

Install FFmpeg with ffprobe, libx264, WebP and AAC support. Set FFMPEG_BIN and FFPROBE_BIN if outside PATH. Set upload_max_filesize to 150M and post_max_size above that. Run the video worker under an isolated low-privilege account with CPU, memory and disk quotas. Set REDIS_QUEUE_RETRY_AFTER above the worker timeout and supervise separate workers.

    php artisan queue:work redis --queue=video --timeout=600 --tries=2
    php artisan queue:work redis --queue=default

Configure EXPO_ACCESS_TOKEN on the server for push security. Expo delivery receipts need a delayed queue. Never use the synchronous queue for real push or video processing. Set Reverb allowed origins to the actual client hosts.

The test suite includes an FFmpeg boundary check and a loopback Reverb test using Node and ws from mobile/node_modules. Install the mobile packages first. On this machine the temporary FFmpeg directory is %TEMP%\silm-ffmpeg\ffmpeg-9.1-essentials_build\bin. The browser entry test uses installed Chrome and playwright-core. Start Expo on localhost:18117 with EXPO_PUBLIC_API_URL=http://127.0.0.1:18118/api/v1 and Laravel on 127.0.0.1:18118 with APP_ENV=testing, CACHE_STORE=array, SESSION_DRIVER=array and CORS_ALLOWED_ORIGINS=http://localhost:18117. Run php tests/entry-browser.php from backend. Keep test servers loopback-only.
