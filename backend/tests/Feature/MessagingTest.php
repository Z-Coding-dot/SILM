<?php

namespace Tests\Feature;

use App\Events\ThreadEvent;
use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class MessagingTest extends TestCase
{
    use DatabaseTransactions;

    private function loginAs(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('phone')->plainTextToken);
    }

    public function test_foreground_presence_is_private_session_scoped_and_expires(): void
    {
        [$a,$b,$outsider] = User::factory()->count(3)->create()->map(fn ($u) => $u->refresh());
        foreach ([$a, $b, $outsider] as $person) {
            $person->settings()->create();
        }
        $path = '/api/v1/me/presence';
        $this->loginAs($a);
        $this->postJson('/api/v1/conversations', ['peer_id' => $b->public_id])->assertOk();
        $first = $a->createToken('first')->plainTextToken;
        $second = $a->createToken('second')->plainTextToken;
        $change = function ($token, $active) use ($path) {
            $this->app['auth']->forgetGuards();
            $this->withToken($token)->putJson($path, ['active' => $active])->assertOk();
        };
        $lookup = function ($viewer, $online) use ($path, $a) {
            $this->loginAs($viewer);
            $this->putJson($path, ['active' => true, 'peers' => [$a->public_id]])->assertOk()->assertJsonPath('data', $online ? [$a->public_id] : []);
        };
        $change($first, true);
        $lookup($b, true);
        $lookup($outsider, false);
        $change($second, true);
        $change($first, false);
        $lookup($b, true);
        $change($second, false);
        $lookup($b, false);
        $change($first, true);
        $a->settings()->update(['show_activity' => false]);
        $lookup($b, false);
        $a->settings()->update(['show_activity' => true]);
        $this->travel(36)->seconds();
        $lookup($b, false);
    }

    public function test_private_delivery_history_receipts_and_blocking(): void
    {
        Event::fake([ThreadEvent::class]);
        Storage::fake('s3');
        [$a,$b,$c] = User::factory()->count(3)->create()->map(fn ($u) => $u->refresh());
        foreach ([$a, $b, $c] as $u) {
            $u->settings()->create();
        }
        $this->loginAs($a);
        $base = '/api/v1/conversations';
        $id = $this->postJson($base, ['peer_id' => $b->public_id])->assertOk()->json('data.id');
        $this->postJson($base, ['peer_id' => $b->public_id])->assertJsonPath('data.id', $id);
        $path = $base.'/'.$id;
        $body = ['body' => 'hello', 'client_id' => Str::uuid()];
        $message = $this->postJson($path.'/messages', $body)->assertCreated()->json('data.id');
        $this->postJson($path.'/messages', $body)->assertOk()->assertJsonPath('data.id', $message);
        $original = UploadedFile::fake()->image('pic.png', 2300, 350);
        $file = $this->postJson('/api/v1/media', ['purpose' => 'chat', 'file' => $original])->assertCreated()->json('data.id');
        $media = Media::findOrFail($file);
        $this->assertSame('image/png', $media->mime);
        $this->assertSame($original->getContent(), Storage::disk('s3')->get($media->object_key));
        $photo = $this->postJson($path.'/messages', ['attachment_id' => $file, 'client_id' => Str::uuid()])->assertCreated()->assertJsonCount(1, 'data.attachments')->json('data.id');
        $this->postJson($path.'/typing', ['typing' => true])->assertNoContent();
        $this->loginAs($c);
        $this->getJson($path.'/messages')->assertForbidden();
        $this->postJson($path.'/messages', $body)->assertForbidden();
        $this->loginAs($b);
        $this->getJson($base)->assertOk()->assertJsonPath('data.0.unread', 2)->assertJsonPath('data.0.peer.id', $a->public_id);
        $this->getJson($base.'/unread')->assertJsonPath('data.unread', 2);
        $this->getJson($path.'/messages/'.$message)->assertJsonPath('data.body', 'hello');
        $this->putJson($path.'/read', ['message_id' => $photo])->assertNoContent();
        $this->getJson($base.'/unread')->assertJsonPath('data.unread', 0);
        $this->putJson($path.'/archive')->assertNoContent();
        $this->getJson($base)->assertJsonCount(0, 'data');
        $this->loginAs($a);
        $this->assertNotNull($this->getJson($path.'/messages')->json('data.0.read_at'));
        $this->putJson('/api/v1/users/'.$b->public_id.'/block')->assertOk();
        $this->getJson($path.'/messages')->assertForbidden();
        Event::assertDispatched(ThreadEvent::class, fn ($event) => $event->event === 'message.created');
    }
}
