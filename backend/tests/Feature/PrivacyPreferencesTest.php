<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Posts;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class PrivacyPreferencesTest extends TestCase
{
    use DatabaseTransactions;

    public function test_mention_preference_visibility_and_duplicate_edits(): void
    {
        $author = User::factory()->create();
        $target = User::factory()->create(['username' => 'alex']);
        foreach ([$author, $target] as $user) {
            $user->settings()->create();
            $user->preferences()->create();
        }
        $this->withToken($target->createToken('phone')->plainTextToken);
        $this->patchJson('/api/v1/me/preferences', ['allowMentions' => false])->assertOk();
        $posts = app(Posts::class);
        $publish = fn ($audience) => $posts->create($author, ['caption' => 'Hi @Alex @alex', 'audience' => $audience, 'client_id' => Str::uuid()]);
        $publish('Everyone');
        $this->assertDatabaseCount('notifications', 0);
        $this->patchJson('/api/v1/me/preferences', ['allowMentions' => true])->assertOk();
        $publish('Followers');
        $this->assertDatabaseCount('notifications', 0);
        $post = $publish('Everyone');
        $posts->tags($post);
        $this->assertDatabaseCount('notifications', 1);
        $this->assertDatabaseHas('notifications', ['kind' => 'mention', 'user_id' => $target->id]);
        $post->caption = 'Edited';
        $posts->tags($post);
        $this->assertDatabaseCount('notifications', 0);
    }
}
