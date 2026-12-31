<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class StoryTest extends TestCase
{
    use DatabaseTransactions;

    public function test_text_stories_need_nonempty_text_and_no_attachment(): void
    {
        $owner = User::factory()->create()->refresh();
        $owner->settings()->create();
        $this->withToken($owner->createToken('phone')->plainTextToken);
        $path = '/api/v1/stories';
        $body = ['client_id' => Str::uuid(), 'caption' => 'سلام دنیا'];
        $this->postJson($path, ['client_id' => Str::uuid(), 'caption' => '  '])->assertUnprocessable();
        $this->postJson($path, ['client_id' => Str::uuid(), 'caption' => str_repeat('a', 161)])->assertUnprocessable();
        $this->postJson($path, $body + ['media_id' => Str::uuid()])->assertUnprocessable();
        $id = $this->postJson($path, $body)->assertCreated()->assertJsonPath('data.image', null)->assertJsonPath('data.video', null)->json('data.id');
        $this->postJson($path, $body)->assertOk()->assertJsonPath('data.id', $id);
        $this->getJson($path.'/'.$id)->assertOk()->assertJsonPath('data.caption', $body['caption']);
        $this->assertDatabaseMissing('story_media', ['story_id' => $id]);
    }

    public function test_story_access_replies_and_expiration(): void
    {
        Storage::fake('s3');
        $a = User::factory()->create()->refresh();
        $a->settings()->create();
        $b = User::factory()->create()->refresh();
        $b->settings()->create();
        $this->withToken($a->createToken('phone')->plainTextToken);
        $image = $this->postJson('/api/v1/media', ['purpose' => 'story', 'file' => UploadedFile::fake()->image('story.png')])->assertCreated()->json('data.id');
        $body = ['client_id' => Str::uuid(), 'media_id' => $image, 'audience' => 'Followers'];
        $id = $this->postJson('/api/v1/stories', $body)->assertCreated()->json('data.id');
        $this->postJson('/api/v1/stories', $body)->assertOk()->assertJsonPath('data.id', $id);
        $path = '/api/v1/stories/'.$id;
        $this->app['auth']->forgetGuards();
        $this->withToken($b->createToken('phone')->plainTextToken);
        $this->getJson($path)->assertNotFound();
        $this->putJson('/api/v1/users/'.$a->public_id.'/follow')->assertOk();
        $this->getJson('/api/v1/stories')->assertJsonPath('data.0.id', $id);
        $this->getJson($path)->assertOk()->assertJsonPath('data.id', $id);
        $this->getJson('/api/v1/users/'.$a->public_id.'/stories')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->deleteJson($path)->assertForbidden();
        $this->putJson($path.'/view')->assertJsonPath('data.viewed', true);
        $this->putJson($path.'/view')->assertOk();
        $this->assertDatabaseCount('story_views', 1);
        $this->putJson($path.'/like')->assertJsonPath('data.liked', true);
        $this->deleteJson($path.'/like')->assertJsonPath('data.liked', false);
        $reply = ['client_id' => Str::uuid(), 'body' => 'Hello'];
        $a->settings()->update(['message_requests' => false]);
        $this->postJson($path.'/replies', $reply)->assertForbidden();
        $a->settings()->update(['message_requests' => true]);
        $this->postJson($path.'/replies', $reply)->assertCreated();
        $this->postJson($path.'/replies', $reply)->assertOk();
        $this->assertDatabaseCount('messages', 1);
        $this->assertDatabaseCount('story_replies', 1);
        DB::table('stories')->where('id', $id)->update(['expires_at' => now()->subSecond()]);
        $this->getJson($path)->assertNotFound();
        $this->getJson('/api/v1/stories')->assertJsonCount(0, 'data');
        $this->postJson($path.'/replies', $reply)->assertNotFound();
        $this->app['auth']->forgetGuards();
        $this->withToken($a->createToken('phone')->plainTextToken);
        $this->getJson('/api/v1/notifications')->assertOk()->assertJsonMissing(['kind' => 'story_reply']);
        DB::table('stories')->where('id', $id)->update(['expires_at' => now()->addHour()]);
        $this->deleteJson($path)->assertNoContent();
        $this->getJson($path)->assertNotFound();
    }
}
