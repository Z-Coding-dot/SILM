<?php

namespace Tests\Feature;

use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class IdentityTest extends TestCase
{
    use DatabaseTransactions;

    public static function providers(): array
    {
        return [['apple'], ['google']];
    }

    #[DataProvider('providers')]
    public function test_provider_audience_signature_and_replay(string $provider): void
    {
        $path = '/api/v1/auth/'.$provider;
        config(["identity.$provider.clients" => []]);
        $this->postJson($path.'/nonce')->assertStatus(503);
        config(["identity.$provider.clients" => ['ios', 'android', 'web']]);
        $private = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        $rsa = openssl_pkey_get_details($private)['rsa'];
        Http::fake([config("identity.$provider.keys") => Http::response(['keys' => [
            ['kid' => 'local', 'kty' => 'RSA', 'alg' => 'RS256', 'n' => JWT::urlsafeB64Encode($rsa['n']), 'e' => JWT::urlsafeB64Encode($rsa['e'])],
        ]])]);
        $nonce = $this->postJson($path.'/nonce')->assertOk()->json('data.nonce');
        $payload = ['iss' => config("identity.$provider.issuers.0"), 'nonce' => $nonce, 'exp' => time() + 300, 'iat' => time(), 'sub' => 'subject', 'email_verified' => true, 'email' => 'owner@example.org'];
        $token = fn ($aud) => JWT::encode($payload + ['aud' => $aud], $private, 'RS256', 'local');
        $body = compact('nonce') + ['name' => 'New member', 'username' => 'member', 'accepted' => true];
        $this->postJson($path, $body + ['identity_token' => $token('foreign')])->assertUnauthorized();
        $this->postJson($path, $body + ['identity_token' => $token('ios').'bad'])->assertUnauthorized();
        $body['identity_token'] = $token('ios');
        $this->postJson($path, $body)->assertOk()->assertJsonPath('data.user.username', 'member');
        $this->postJson($path, $body)->assertUnauthorized();
    }
}
