<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class BrowserIdentity
{
    private function settings(string $provider): array
    {
        $config = config("identity.$provider");
        abort_unless($config['web_id'] && $config['secret'] && in_array($config['web_id'], $config['clients'], true), 503, 'Provider is not configured.');
        $config['callback'] = rtrim(config('app.url'), '/')."/api/v1/auth/$provider/callback";
        abort_unless(str_starts_with($config['callback'], 'https://'), 503);

        return $config;
    }

    public function begin(string $provider, bool $web, IdentityVerifier $verifier): array
    {
        $cfg = $this->settings($provider);
        $return = $web ? config('identity.web_return') : 'karaktar://identity';
        abort_unless(! $web || (is_string($return) && str_starts_with($return, 'https://')), 503);
        $state = Str::random(64);
        $proof = Str::random(64);
        $nonce = $verifier->nonce($provider);
        $challenge = hash('sha256', $proof);
        $pkce = Str::random(64);
        Cache::put("oauth:$provider:$state", compact('challenge', 'return', 'nonce', 'pkce'), 300);
        $params = ['state' => $state, 'nonce' => $nonce, 'redirect_uri' => $cfg['callback'], 'client_id' => $cfg['web_id'], 'response_type' => 'code'];
        if ($provider === 'google') {
            $params += ['scope' => 'openid email', 'code_challenge_method' => 'S256', 'code_challenge' => rtrim(strtr(base64_encode(hash('sha256', $pkce, true)), '+/', '-_'), '=')];
        } else {
            $params += ['scope' => 'email', 'response_mode' => 'form_post'];
        }

        return ['url' => $cfg['authorize'].'?'.http_build_query($params, '', '&', PHP_QUERY_RFC3986), 'proof' => $proof, 'return_url' => $return];
    }

    public function callback(string $provider, string $state, ?string $code): string
    {
        $key = "oauth:$provider:$state";
        $flow = Cache::lock("lock:$key", 10)->get(fn () => Cache::pull($key));
        abort_unless($flow, 400);
        if (! $code) {
            return $flow['return'].'?error=cancelled';
        }
        $ticket = Str::random(64);
        Cache::put("ticket:$provider:$ticket", Crypt::encrypt($flow + ['code' => $code]), 90);

        return $flow['return'].'?ticket='.$ticket;
    }

    public function redeem(string $provider, string $proof, string $ticket, IdentityVerifier $verifier): object
    {
        $cfg = $this->settings($provider);
        $key = "ticket:$provider:$ticket";
        $encrypted = Cache::lock("lock:$key", 10)->get(fn () => Cache::pull($key));
        abort_unless($encrypted, 422, 'Sign in again.');
        $flow = Crypt::decrypt($encrypted);
        abort_unless(hash_equals($flow['challenge'], hash('sha256', $proof)), 422, 'Invalid sign-in session.');
        $params = ['client_id' => $cfg['web_id'], 'client_secret' => $cfg['secret'], 'code' => $flow['code'], 'redirect_uri' => $cfg['callback'], 'grant_type' => 'authorization_code'];
        if ($provider === 'google') {
            $params['code_verifier'] = $flow['pkce'];
        }
        try {
            $response = Http::asForm()->withoutRedirecting()->timeout(8)->post($cfg['token'], $params);
        } catch (ConnectionException) {
            abort(503, 'Identity provider unavailable.');
        }
        abort_unless($response->successful() && is_string($response->json('id_token')), 422, 'Provider sign-in failed.');
        $claims = $verifier->verify($provider,$response->json('id_token'),$flow['nonce']);
        abort_unless($claims->aud === $cfg['web_id'],422);

        return $claims;
    }
}
