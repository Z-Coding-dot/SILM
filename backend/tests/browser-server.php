<?php

// Local browser QA only. Serve via php -S with the public web root.
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Foundation\Bootstrap\LoadConfiguration;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

if (PHP_SAPI !== 'cli-server' || getenv('APP_ENV') !== 'testing' || ($_SERVER['REMOTE_ADDR'] ?? '') !== '127.0.0.1') {
    http_response_code(403);
    exit;
}
require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$app->afterBootstrapping(LoadConfiguration::class, function ($app) {
    if ($app['config']->get('database.connections.pgsql.database') !== 'silm_test' || ! preg_match('/^qa(?:_[0-9]{8})?$/D', (string) $app['config']->get('database.connections.pgsql.search_path'))) {
        throw new RuntimeException('QA database required.');
    }
    if (env('KARAKTAR_BROWSER_REVERB', false)) {
        $app['config']->set('broadcasting.default', 'reverb');
    }
    $app['config']->set('cache.stores.file.path', storage_path('framework/testing/browser-cache'));
    $app['config']->set('filesystems.disks.local.root', storage_path('framework/testing/browser-media'));
});
$app->booted(fn () => Storage::set('s3', Storage::disk('local')));
$app->handleRequest(Request::capture());
