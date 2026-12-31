<?php

namespace Tests\Feature;

use App\Models\User;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Http;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class IdentityTest extends TestCase
{
    use DatabaseTransactions;

    #[DataProvider('providers')]
    public function test_browser_redirect_is_bound_to_the_requesting_client(string $provider): void
    {
        $path = '/api/v1/auth/'.$provider;
        config(['app.url' => 'https://qa.example.test', "identity.$provider.clients" => ['web'], "identity.$provider.web_id" => 'web', "identity.$provider.secret" => 'sample']);
        $private = openssl_pkey_new(['private_key_bits' => 2048, 'private_key_type' => OPENSSL_KEYTYPE_RSA]);
        $rsa = openssl_pkey_get_details($private)['rsa'];
        $begin = function () use ($path, $provider) {
            $flow = $this->postJson($path.'/start', ['web' => false])->assertOk()->json('data');
            parse_str(parse_url($flow['url'], PHP_URL_QUERY), $params);
            $params = ['code' => 'provider-code', 'state' => $params['state'], 'nonce' => $params['nonce']];
            $response = $this->call($provider === 'apple' ? 'POST' : 'GET', $path.'/callback', $params)->assertStatus(303);
            $redirect = $response->headers->get('Location');
            $this->assertStringStartsWith('karaktar://identity?ticket=', $redirect);
            parse_str(parse_url($redirect, PHP_URL_QUERY), $result);

            return [$params['nonce'], ['ticket' => $result['ticket'], 'proof' => $flow['proof']]];
        };
        [, $bad] = $begin();
        $bad['proof'] = str_repeat('x', 64);
        $this->postJson($path, $bad)->assertUnprocessable();
        [$nonce,$body] = $begin();
        $token = JWT::encode(['iss' => config("identity.$provider.issuers.0"), 'nonce' => $nonce, 'exp' => time() + 300, 'iat' => time(), 'aud' => 'web', 'sub' => 'example', 'email_verified' => true, 'email' => 'member@example.org'], $private, 'RS256', 'local');
        Http::fake([config("identity.$provider.token") => Http::response(['id_token' => $token]), config("identity.$provider.keys") => Http::response(['keys' => [
            ['kid' => 'local', 'kty' => 'RSA', 'alg' => 'RS256', 'n' => JWT::urlsafeB64Encode($rsa['n']), 'e' => JWT::urlsafeB64Encode($rsa['e'])],
        ]])]);
        $body += ['name' => 'Member', 'username' => 'member', 'accepted' => true];
        $this->postJson($path, $body)->assertOk()->assertJsonPath('data.user.username', 'member');
        $this->postJson($path, $body)->assertUnprocessable();
    }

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
        $owner = User::factory()->create();
        $this->withToken($owner->createToken('phone')->plainTextToken);
        $payload['nonce'] = $this->postJson($path.'/nonce')->assertOk()->json('data.nonce');
        $payload['sub'] = 'another-identity';
        $newToken = JWT::encode($payload + ['aud' => 'ios'], $private, 'RS256', 'local');
        $this->postJson($path.'/link', ['nonce' => $payload['nonce'], 'identity_token' => $newToken])->assertNoContent();
        $this->assertDatabaseHas('identities', ['user_id' => $owner->id, 'subject' => $payload['sub'], 'provider' => $provider]);
    }
}
