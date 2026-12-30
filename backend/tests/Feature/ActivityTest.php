<?php

namespace Tests\Feature;

use App\Events\NotificationCreated;
use App\Jobs\ExpoDelivery;
use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class ActivityTest extends TestCase
{
    use DatabaseTransactions;

    private function loginAs(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('phone')->plainTextToken);
    }

    public function test_publication_and_interaction_notifications_are_delivered_once(): void
    {
        Queue::fake();
        Event::fake([NotificationCreated::class]);
        Storage::fake('s3');
        [$owner, $reader, $peer] = User::factory()->count(3)->create();
        foreach ([$owner, $reader, $peer] as $person) {
            $person->refresh();
            $person->settings()->create();
            $person->preferences()->create();
        }
        $video = Media::forceCreate(['user_id' => $owner->id, 'purpose' => 'reel', 'object_key' => 'video/test.mp4', 'bytes' => 128, 'mime' => 'video/mp4', 'duration_ms' => 2000, 'status' => 'ready', 'variants' => ['thumbnail' => 'video/test.jpg']]);
        foreach (['post' => [], 'reel' => ['video_id' => $video->id]] as $type => $fields) {
            $this->loginAs($owner);
            $base = '/api/v1/'.$type.'s';
            $payload = $fields + ['client_id' => Str::uuid(), 'caption' => 'New'];
            $id = $this->postJson($base, $payload)->assertCreated()->json('data.id');
            $this->postJson($base, $payload)->assertOk()->assertJsonPath('data.id', $id);
            $path = $base.'/'.$id;
            $this->putJson($path.'/like')->assertOk();
            $this->loginAs($reader);
            $message = ['client_id' => Str::uuid(), 'body' => 'Great'];
            for ($i = 0; $i < 2; $i++) {
                $this->putJson($path.'/like')->assertOk();
                $parent = $this->postJson($path.'/comments', $message)->assertOk()->json('data.id');
            }
            $this->loginAs($peer);
            $this->postJson($path.'/comments', ['client_id' => Str::uuid(), 'body' => 'Agreed', 'parent_id' => $parent])->assertOk();
            $this->assertDatabaseHas('notifications', ['user_id' => $reader->id, 'kind' => 'reply', 'target_id' => $id]);
            $this->loginAs($owner);
            $items = collect($this->getJson('/api/v1/notifications')->assertOk()->json('data'))->where('target_id', $id);
            $this->assertEqualsCanonicalizing(['published', 'like', 'comment', 'comment'], $items->pluck('kind')->all());
            $this->deleteJson($path)->assertNoContent();
            $this->assertDatabaseMissing('notifications', ['target_type' => $type, 'target_id' => $id]);
        }
    }

    public function test_device_inbox_read_and_invalid_receipt(): void
    {
        Queue::fake();
        Event::fake([NotificationCreated::class]);
        Http::fake(['*/push/send' => Http::response(['data' => [['id' => 'receipt', 'status' => 'ok']]]),
            '*/push/getReceipts' => Http::response(['data' => ['receipt' => ['status' => 'error', 'details' => ['error' => 'DeviceNotRegistered']]]])]);
        $a = User::factory()->create()->refresh();
        $b = User::factory()->create()->refresh();
        $b->settings()->create();
        $b->preferences()->create();
        $b->preferences()->update(['push_notifications' => true]);
        $device = ['id' => (string) Str::uuid(), 'expo_token' => 'ExponentPushToken[Example1]'];
        $this->loginAs($b);
        $this->putJson('/api/v1/me/devices', $device)->assertOk();
        $this->getJson('/api/v1/me/realtime')->assertOk()->assertJsonPath('data.user_id', $b->public_id)->assertJsonMissingPath('data.secret');
        $this->deleteJson('/api/v1/me/devices/'.$device['id'])->assertNoContent();
        $this->assertDatabaseCount('user_devices', 0);
        $this->putJson('/api/v1/me/devices', $device)->assertOk();
        $this->loginAs($a);
        $this->putJson('/api/v1/me/devices', $device)->assertConflict();
        $this->putJson('/api/v1/users/'.$b->public_id.'/follow')->assertOk();
        Event::assertDispatched(NotificationCreated::class);
        Queue::assertPushed(ExpoDelivery::class);
        $this->loginAs($b);
        $path = '/api/v1/notifications';
        $id = $this->getJson($path)->assertOk()->assertJsonPath('unread', 1)->json('data.0.id');
        (new ExpoDelivery($id, $device['id']))->handle();
        Queue::assertPushed(ExpoDelivery::class, fn ($job) => $job->ticket === 'receipt');
        (new ExpoDelivery($id, $device['id'], 'receipt', hash('sha256', $device['expo_token'])))->handle();
        $this->assertDatabaseCount('user_devices', 0);
        $this->loginAs($a);
        $this->putJson($path.'/'.$id.'/read')->assertNotFound();
        $this->loginAs($b);
        $this->putJson($path.'/'.$id.'/read')->assertJsonPath('data.unread', 0);
        $this->putJson($path.'/read-all')->assertJsonPath('data.unread', 0);
        $this->deleteJson($path.'/'.$id)->assertNoContent();
    }

    public function test_logout_removes_only_the_current_device_registration(): void
    {
        $user = User::factory()->create();
        $this->loginAs($user);
        $first = ['id' => (string) Str::uuid(), 'expo_token' => 'ExpoPushToken[first]'];
        $this->putJson('/api/v1/me/devices', $first)->assertOk();
        $this->loginAs($user);
        $second = ['id' => (string) Str::uuid(), 'expo_token' => 'ExpoPushToken[second]'];
        $this->putJson('/api/v1/me/devices', $second)->assertOk();
        $this->postJson('/api/v1/auth/logout')->assertNoContent();
        $this->assertDatabaseHas('user_devices', $first);
        $this->assertDatabaseMissing('user_devices', $second);
    }
}
