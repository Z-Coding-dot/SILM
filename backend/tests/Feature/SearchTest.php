<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\Posts;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Tests\TestCase;

class SearchTest extends TestCase
{
    use DatabaseTransactions;

    public function test_explore_filters_visibility_and_hashtags(): void
    {
        $author = User::factory()->create(['username' => 'traveller'])->refresh();
        $author->settings()->create();
        app(Posts::class)->create($author, ['caption' => 'Kabul #Valley', 'client_id' => Str::uuid()]);
        $this->getJson('/api/v1/search?q=%40traveller')->assertOk()->assertJsonPath('data.users.items.0.id', $author->public_id);
        $this->getJson('/api/v1/search?q=%23valley')->assertOk()->assertJsonPath('data.hashtags.items.0.name', 'valley');
        $this->getJson('/api/v1/search?topic=Places%20to%20visit')->assertOk()->assertJsonCount(1, 'data.posts.items');
        $this->getJson('/api/v1/search?topic=Family')->assertJsonCount(0, 'data.posts.items');
        $this->getJson('/api/v1/search?topic=unknown')->assertUnprocessable();
        $author->settings()->update(['private_account' => true]);
        $this->getJson('/api/v1/search?q=valley')->assertJsonCount(0, 'data.posts.items')->assertJsonCount(0, 'data.hashtags.items');
    }
}
