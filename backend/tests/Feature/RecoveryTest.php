<?php

namespace Tests\Feature;

use App\Models\User;
use App\Notifications\AccountCode;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class RecoveryTest extends TestCase
{
    use DatabaseTransactions;

    public function test_recovery_phone_requires_both_verified_contacts(): void
    {
        Notification::fake();
        $user = User::factory()->create(['phone' => '+12025550122']);
        $path = '/api/v1/auth/forgot-password';
        $body = ['contact' => $user->phone];
        $this->postJson($path, $body)->assertAccepted();
        Notification::assertNothingSent();
        $user->forceFill(['phone_verified_at' => now(), 'email_verified_at' => null])->save();
        $this->postJson($path, $body)->assertAccepted();
        Notification::assertNothingSent();
        $user->markEmailAsVerified();
        $this->postJson($path, $body)->assertAccepted()->assertJsonStructure(['data' => ['challenge']]);
        $initial = $this->postJson($path, $body)->assertAccepted()->json('data.challenge');
        $this->travel(61)->seconds();
        $replacement = $this->postJson('/api/v1/auth/resend', ['challenge' => $initial])->assertAccepted()->json('data.challenge');
        $this->assertNotSame($initial, $replacement);
        $this->assertDatabaseHas('auth_challenges', ['id' => $replacement, 'user_id' => $user->id]);
        Notification::assertSentTo($user, AccountCode::class);
    }
}
