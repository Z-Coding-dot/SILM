<?php

namespace Tests;

use Illuminate\Foundation\Http\Events\RequestHandled;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        if (getenv('KARAKTAR_ROUTE_AUDIT') !== '1') {
            return;
        }

        $test = class_basename(static::class).'::'.$this->name();
        $this->app['events']->listen(RequestHandled::class, static function ($event) use ($test) {
            $route = $event->request->route();
            if ($route && str_starts_with($route->uri(), 'api/')) {
                // Record templates only. No account, token, URL parameters or request data.
                file_put_contents(storage_path('framework/testing/routes.ndjson'), json_encode([
                    $event->request->method().' '.$route->uri(), $event->response->getStatusCode(), $test,
                ]).PHP_EOL, FILE_APPEND | LOCK_EX);
            }
        });
    }
}
