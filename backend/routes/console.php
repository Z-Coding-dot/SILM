<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::call(function () {
    foreach (glob(storage_path('app/private/reel-parts/*.part')) as $path) {
        if (filemtime($path) < now()->subDay()->timestamp) {
            $handle = fopen($path.'.id', 'c+b');
            clearstatcache(true, $path);
            if (flock($handle, LOCK_EX | LOCK_NB) && is_file($path) && filemtime($path) < now()->subDay()->timestamp) {
                ftruncate($handle, 0);
                unlink($path);
            }
            fclose($handle);
        }
    }
})->daily();
