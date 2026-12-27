<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use DatabaseTransactions;

    public function test_profile_ownership_and_preference_boundaries(): void
    {
        $this->patchJson('/api/v1/me', ['name' => 'Anonymous'])->assertUnauthorized();
        $user = User::factory()->create();
        $user->profile()->create();
        $user->settings()->create();
        $user->preferences()->create();
        $other = User::factory()->create(['username' => 'other']);
        $this->withToken($user->createToken('test')->plainTextToken);
        $this->patchJson('/api/v1/me', ['username' => 'OTHER'])->assertUnprocessable();
        $avatar = (string) Str::uuid();
        DB::table('media')->insert(['id' => $avatar, 'user_id' => $other->id, 'object_key' => Str::random(), 'mime' => 'image/jpeg', 'bytes' => 100, 'status' => 'ready', 'purpose' => 'avatar']);
        $this->patchJson('/api/v1/me', ['avatar_id' => $avatar])->assertUnprocessable();
        $this->patchJson('/api/v1/me', ['name' => 'Updated', 'username' => 'PERSON', 'bio' => 'Intro', 'id' => $other->id, 'is_admin' => true])
            ->assertOk()->assertJsonPath('data.username', 'person')->assertJsonPath('data.bio', 'Intro');
        $this->assertFalse($user->refresh()->is_admin);
        $this->assertSame('other', $other->refresh()->username);
        $this->patchJson('/api/v1/me/preferences', ['privateAccount' => true, 'emailUpdates' => true])->assertOk()->assertJsonPath('data.privateAccount', true);
        $this->getJson('/api/v1/me/preferences')->assertJsonPath('data.emailUpdates', true);
    }
}
