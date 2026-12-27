<?php

namespace Tests\Feature;

use App\Events\ThreadEvent;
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
        $file = $this->postJson('/api/v1/media', ['purpose' => 'chat', 'file' => UploadedFile::fake()->image('pic.png')])->assertCreated()->json('data.id');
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
