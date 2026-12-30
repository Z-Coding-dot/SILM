<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\AccountCode;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AccountTest extends TestCase
{
    use DatabaseTransactions;

    public function test_registration_verification_session_and_logout(): void
    {
        Notification::fake();
        $login = ['email' => 'test@example.org', 'password' => 'longpassword1'];
        $payload = $login + ['username' => 'Test.Name', 'name' => 'Example', 'accepted' => true, 'is_admin' => true];
        $challenge = $this->postJson('/api/v1/auth/register', $payload)->assertCreated()->json('data.challenge');
        $user = User::where('email', $login['email'])->firstOrFail();
        $this->assertFalse($user->is_admin);
        $this->getJson('/api/v1/users/availability?username=TEST.NAME')->assertJsonPath('data.available', false);
        $this->postJson('/api/v1/auth/register', $payload)->assertUnprocessable();
        $code = Notification::sent($user, AccountCode::class)->first()->code;
        $session = $this->postJson('/api/v1/auth/verify', compact('challenge', 'code'))->assertOk()->assertJsonPath('data.user.username', 'test.name')->json('data.token');
        $this->assertNotEmpty($session);
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $this->postJson('/api/v1/auth/verify', compact('challenge', 'code'))->assertUnprocessable();
        $token = $this->postJson('/api/v1/auth/login', $login)->assertOk()->assertJsonMissingPath('data.challenge')->json('data.token');
        $this->withToken($token)->getJson('/api/v1/me')->assertOk()->assertJsonPath('data.username', 'test.name')->assertJsonMissingPath('data.password');
        $this->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_reset_grant_is_single_use_and_revokes_tokens(): void
    {
        Notification::fake();
        $user = User::factory()->create();
        $user->createToken('phone');
        $challenge = $this->postJson('/api/v1/auth/forgot-password', ['contact' => $user->email])->assertAccepted()->json('data.challenge');
        $code = Notification::sent($user, AccountCode::class)->first()->code;
        $grant = $this->postJson('/api/v1/auth/verify', compact('challenge', 'code'))->assertOk()->assertJsonMissingPath('data.token')->json('data.grant');
        $payload = ['grant' => $grant, 'password' => 'changed123', 'password_confirmation' => 'changed123'];
        $this->postJson('/api/v1/auth/reset-password', $payload)->assertNoContent();
        $this->assertSame(0, $user->tokens()->count());
        $this->postJson('/api/v1/auth/reset-password', $payload)->assertUnprocessable();
    }
}
