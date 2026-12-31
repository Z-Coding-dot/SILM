<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class PostTest extends TestCase
{
    use DatabaseTransactions;

    protected function member(): User
    {
        $user = User::factory()->create()->refresh();
        $user->settings()->create();

        return $user;
    }

    protected function loginAs(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('phone')->plainTextToken);
    }

    public function test_views_count_unique_readers_only(): void
    {
        $author = $this->member();
        $this->loginAs($author);
        $id = $this->postJson('/api/v1/posts', ['client_id' => Str::uuid(), 'caption' => 'Read me'])->assertCreated()->json('data.id');
        $url = '/api/v1/posts/'.$id.'/views';
        $this->postJson($url)->assertJsonPath('data.views', 0);
        $this->loginAs($this->member());
        $this->postJson($url)->assertJsonPath('data.views', 1);
        $this->postJson($url)->assertJsonPath('data.views', 1);
        $this->getJson('/api/v1/users/'.$author->public_id.'/posts')->assertJsonPath('data.0.views', 1);
    }

    public function test_create_edit_and_delete(): void
    {
        $a = $this->member();
        $this->loginAs($a);
        $this->postJson('/api/v1/posts', ['client_id' => Str::uuid()])->assertUnprocessable();
        $body = ['client_id' => Str::uuid(), 'caption' => 'Hi #Community #community'];
        $id = $this->postJson('/api/v1/posts', $body)->assertCreated()->json('data.id');
        $this->postJson('/api/v1/posts', $body)->assertOk()->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('post_hashtags', 1);
        $this->getJson('/api/v1/me/posts')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->getJson('/api/v1/feed')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->getJson('/api/v1/users/'.$a->public_id.'/posts')->assertOk()->assertJsonPath('data.0.id', $id);
        $this->patchJson('/api/v1/posts/'.$id, ['caption' => 'Edited'])->assertOk();
        $this->assertDatabaseCount('post_hashtags', 0);
        $this->loginAs($this->member());
        $this->deleteJson('/api/v1/posts/'.$id)->assertForbidden();
        $this->patchJson('/api/v1/posts/'.$id, ['caption' => 'Other'])->assertForbidden();
        $this->loginAs($a);
        $this->deleteJson('/api/v1/posts/'.$id)->assertNoContent();
        $this->getJson('/api/v1/posts/'.$id)->assertNotFound();
    }

    public function test_images_and_followers_only_feed(): void
    {
        Storage::fake('s3');
        $a = $this->member();
        $b = $this->member();
        $this->loginAs($a);
        $ids = [];
        foreach (['one', 'two'] as $name) {
            $ids[] = $this->postJson('/api/v1/media', ['purpose' => 'post', 'file' => UploadedFile::fake()->image($name.'.png')])->assertCreated()->json('data.id');
        }
        $body = ['client_id' => Str::uuid(), 'media_ids' => $ids, 'audience' => 'Followers'];
        $id = $this->postJson('/api/v1/posts', $body)->assertCreated()->assertJsonCount(2, 'data.images')->json('data.id');
        $this->assertDatabaseHas('post_media', ['post_id' => $id, 'position' => 1, 'media_id' => $ids[1]]);
        $this->loginAs($b);
        $this->postJson('/api/v1/posts', $body)->assertUnprocessable();
        $this->getJson('/api/v1/posts/'.$id)->assertNotFound();
        $this->getJson('/api/v1/feed')->assertJsonCount(0, 'data');
        $this->putJson('/api/v1/users/'.$a->public_id.'/follow')->assertOk();
        $this->getJson('/api/v1/feed?filter=following')->assertJsonPath('data.0.id', $id)->assertJsonPath('data.0.relationship', 'following');
        $this->putJson('/api/v1/users/'.$a->public_id.'/block')->assertOk();
        $this->getJson('/api/v1/posts/'.$id)->assertNotFound();
    }

    public function test_actions_counts_retry_visibility_and_reports(): void
    {
        $a = $this->member();
        $this->loginAs($a);
        $id = $this->postJson('/api/v1/posts', ['client_id' => Str::uuid(), 'caption' => 'Hello'])->json('data.id');
        $path = '/api/v1/posts/'.$id;
        $b = $this->member();
        $this->loginAs($b);
        foreach (['like', 'bookmark', 'repost'] as $action) {
            $this->putJson($path.'/'.$action)->assertOk();
            $this->putJson($path.'/'.$action)->assertJsonPath('data.count', 1);
        }
        $this->getJson($path.'/likes')->assertJsonPath('data.0.id', $b->public_id);
        $this->getJson('/api/v1/me/bookmarks')->assertJsonPath('data.0.saved', true);
        $this->getJson('/api/v1/me/reposts')->assertJsonPath('data.0.reposted', true);
        $share = ['client_id' => Str::uuid()];
        $this->postJson($path.'/shares', $share)->assertOk();
        $this->postJson($path.'/shares', $share)->assertJsonPath('data.count', 1);
        $this->putJson($path.'/interest', ['value' => 'less'])->assertOk();
        $this->getJson('/api/v1/feed')->assertJsonCount(0, 'data');
        $this->getJson($path)->assertJsonPath('data.interest', 'less')->assertJsonPath('data.owned', false);
        $this->deleteJson($path.'/interest')->assertOk();
        $this->getJson('/api/v1/feed')->assertJsonCount(1, 'data');
        foreach (['like', 'bookmark', 'repost'] as $action) {
            $this->deleteJson($path.'/'.$action)->assertJsonPath('data.count', 0);
        }
        $report = ['target_type' => 'post', 'target_id' => $id];
        $this->postJson('/api/v1/reports', $report)->assertAccepted();
        $this->postJson('/api/v1/reports', $report)->assertAccepted();
        $this->assertDatabaseCount('reports', 1);
        $this->getJson($path)->assertJsonPath('data.reported', true)->assertJsonPath('data.interest', null);
        $this->loginAs($a);
        $this->getJson($path)->assertJsonPath('data.reported', false)->assertJsonPath('data.owned', true);
    }

    public function test_thread_replies_and_comment_access(): void
    {
        $a = $this->member();
        $this->loginAs($a);
        $post = $this->postJson('/api/v1/posts', ['client_id' => Str::uuid(), 'caption' => 'First'])->json('data.id');
        $path = '/api/v1/posts/'.$post.'/comments';
        $body = ['client_id' => Str::uuid(), 'body' => 'Text'];
        $id = $this->postJson($path, $body)->assertOk()->json('data.id');
        $this->postJson($path, $body)->assertJsonPath('data.id', $id);
        $this->assertDatabaseCount('post_comments', 1);
        $comment = '/api/v1/comments/'.$id;
        $this->patchJson($comment, ['body' => 'Edited'])->assertJsonPath('data.body', 'Edited');
        $b = $this->member();
        $this->loginAs($b);
        $this->patchJson($comment, ['body' => 'Changed'])->assertForbidden();
        $this->deleteJson($comment)->assertForbidden();
        $this->putJson($comment.'/like')->assertJsonPath('data.likes', 1);
        $this->deleteJson($comment.'/like')->assertJsonPath('data.likes', 0);
        $this->postJson($path, ['body' => 'Reply', 'parent_id' => $id, 'client_id' => Str::uuid()])->assertJsonPath('data.parent_id', $id);
        $this->getJson($path)->assertJsonCount(2, 'data');
        $this->assertDatabaseHas('notifications', ['kind' => 'reply', 'user_id' => $a->id]);
        $this->loginAs($a);
        $this->deleteJson($comment)->assertNoContent();
        $this->getJson($path)->assertJsonCount(1, 'data');
    }
}
