<?php

namespace App\Providers;

use App\Models\Content;
use App\Policies\ContentPolicy;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\ServiceProvider;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        if (! $this->app->runningInConsole() && $this->app->environment('testing')) {
            abort_unless(in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true), 403);
        }
        // Laravel validates the signed URL before invoking this disk callback.
        // AVPlayer probes the first two bytes and then seeks using Range requests.
        $local = Storage::disk('local');
        $local->serveUsing(static function (Request $request, string $path, array $headers) use ($local) {
            if (! preg_match('~^video/[a-f0-9-]+\.mp4$~D', $path)) {
                return $local->response($path, null, $headers);
            }

            return new BinaryFileResponse($local->path($path), 200, $headers + ['Content-Type' => 'video/mp4'], false);
        });
        if ($this->app->environment('local') && config('filesystems.default') === 'local') {
            // Media services request the private S3 disk. Use signed local URLs for development.
            Storage::set('s3', $local);
        }
        Gate::policy(Content::class, ContentPolicy::class);
        RateLimiter::for('account', fn (Request $request) => [
            Limit::perMinute(20)->by('ip:'.$request->ip()),
            Limit::perMinute(5)->by($request->path().':'.hash('sha256', strtolower(trim((string) $request->string('email', $request->string('contact', $request->ip())->toString()))))),
        ]);
        RateLimiter::for('api', fn (Request $request) => Limit::perMinute(60)->by($request->user('sanctum')?->id ?? $request->ip())
        );
    }
}
