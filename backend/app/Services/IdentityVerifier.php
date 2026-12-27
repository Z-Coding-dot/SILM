<?php

namespace App\Services;

use Firebase\JWT\JWK;
use Firebase\JWT\JWT;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class IdentityVerifier
{
    public function nonce(string $provider): string
    {
        abort_unless(config("identity.$provider.clients"), 503, 'Provider is not configured.');
        $nonce = Str::random(64);
        Cache::put("identity:$provider:$nonce", true, 300);

        return $nonce;
    }

    public function verify(string $provider, string $token, string $nonce): object
    {
        $settings = config("identity.$provider");
        abort_unless($settings['clients'] ?? [], 503, 'Provider is not configured.');
        $key = "identity:$provider:$nonce";
        abort_unless(Cache::has($key), 401, 'Invalid challenge.');
        $jwks = Cache::remember("jwks:$provider", 3600, function () use ($settings) {
            try {
                return Http::timeout(5)->withoutRedirecting()->get($settings['keys'])->throw()->json();
            } catch (\Throwable) {
                abort(503, 'Identity provider unavailable.');
            }
        });
        try {
            $keys = array_filter($jwks['keys'], fn ($key) => ($key['alg'] ?? null) === 'RS256' && ($key['kty'] ?? null) === 'RSA' && ($key['use'] ?? 'sig') === 'sig');
            $claims = JWT::decode($token, JWK::parseKeySet(['keys' => $keys]));
        } catch (\Throwable) {
            abort(401, 'Invalid identity token.');
        }
        abort_unless(in_array($claims->iss ?? null, $settings['issuers'], true)
            && in_array($claims->aud ?? null, $settings['clients'], true)
            && (! isset($claims->azp) || in_array($claims->azp, $settings['clients'], true))
            && is_int($claims->exp ?? null) && $claims->exp > time()
            && is_int($claims->iat ?? null) && $claims->iat <= time()
            && is_string($claims->sub ?? null) && strlen($claims->sub) > 0 && strlen($claims->sub) <= 255
            && ($claims->nonce ?? null) === $nonce, 401, 'Invalid identity token.');
        abort_unless(Cache::lock("consume:$key", 10)->get(fn () => Cache::pull($key) === true), 401, 'Challenge already consumed.');

        return $claims;
    }
}
