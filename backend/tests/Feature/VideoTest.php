<?php

namespace Tests\Feature;

use App\Jobs\ProcessVideo;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class VideoTest extends TestCase
{
    use DatabaseTransactions;

    public function test_database_worker_processes_a_queued_reel(): void
    {
        Storage::fake('s3');
        config(['queue.default' => 'database', 'queue.connections.database.retry_after' => 720]);
        $user = User::factory()->create();
        $this->withToken($user->createToken('phone')->plainTextToken);
        $clip = tempnam(sys_get_temp_dir(), 'worker');
        try {
            (new Process([config('video.encoder'), '-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=s=96x96:r=25:d=2', '-c:v', 'libx264', '-f', 'mp4', $clip]))->mustRun();
            $id = $this->postJson('/api/v1/media/videos', ['purpose' => 'reel', 'file' => new UploadedFile($clip, 'check.mp4', 'video/mp4', null, true)])->assertAccepted()->json('data.id');
            $this->assertDatabaseHas('jobs', ['queue' => 'video']);
            $this->getJson('/api/v1/media/'.$id)->assertJsonPath('data.status', 'pending');
            $this->artisan('queue:work database --queue=video --once --tries=1 --timeout=600')->assertExitCode(0);
            $this->getJson('/api/v1/media/'.$id)->assertJsonPath('data.status', 'ready')->assertJsonPath('data.duration_ms', 2000);
            Storage::disk('s3')->assertExists(["video/$id.mp4", "video/$id.jpg"]);
        } finally {
            unlink($clip);
        }
    }

    public function test_reel_parts_reassemble_a_31_second_video(): void
    {
        Queue::fake();
        Storage::fake('s3');
        $user = User::factory()->create();
        $this->withToken($user->createToken('phone')->plainTextToken);
        $file = tempnam(sys_get_temp_dir(), 'parts');
        try {
            (new Process([config('video.encoder'), '-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=320x240:r=25:d=31', '-c:v', 'libx264', '-f', 'mp4', $file]))->mustRun();
            $oversize = new UploadedFile($file, 'clip.mp4', 'video/mp4', UPLOAD_ERR_INI_SIZE, true);
            $this->postJson('/api/v1/media/videos', ['purpose' => 'reel', 'file' => $oversize])->assertStatus(413);
            $bytes = file_get_contents($file);
            $this->assertGreaterThan(737280, strlen($bytes));
            $base = ['upload' => (string) Str::uuid(), 'size' => strlen($bytes)];
            $url = '/api/v1/media/reel-parts';
            foreach (str_split($bytes, 737280) as $i => $chunk) {
                $part = $base + ['offset' => $i * 737280, 'chunk' => base64_encode($chunk)];
                if ($i === 1) {
                    $this->postJson($url, array_replace($part, ['upload' => (string) Str::uuid()]))->assertStatus(409);
                }
                $response = $this->postJson($url, $part);
                if ($part['offset'] + strlen($chunk) < strlen($bytes)) {
                    $response->assertOk()->assertJsonPath('data.offset', $part['offset'] + strlen($chunk));
                }
            }
            $id = $response->assertAccepted()->json('data.id');
            app()->call([new ProcessVideo($id), 'handle']);
            $this->getJson('/api/v1/media/'.$id)->assertJsonPath('data.status', 'ready')->assertJsonPath('data.duration_ms', 31000);
        } finally {
            unlink($file);
        }
    }

    public function test_exact_boundary_with_real_video(): void
    {
        Queue::fake();
        Storage::fake('s3');
        $owner = User::factory()->create();
        $owner->settings()->create();
        $this->withToken($owner->createToken('phone')->plainTextToken);
        foreach (['100.000', '100.040', '127.500'] as $duration) {
            $clipPath = tempnam(sys_get_temp_dir(), 'clip');
            try {
                (new Process([config('video.encoder'), '-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=64x64:r=25:d='.$duration, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo:d='.$duration, '-c:v', 'libx264', '-f', 'mp4', $clipPath]))->mustRun();
                $file = new UploadedFile($clipPath, 'clip.mp4', 'video/mp4', null, true);
                $id = $this->postJson('/api/v1/media/videos', ['file' => $file, 'purpose' => 'reel', 'duration_ms' => 1])->assertAccepted()->json('data.id');
                Queue::assertPushed(ProcessVideo::class, fn ($job) => $job->id === $id);
                $this->getJson('/api/v1/media/'.$id)->assertJsonPath('data.url', null);
                app()->call([new ProcessVideo($id), 'handle']);
                $response = $this->getJson('/api/v1/media/'.$id)->assertOk()->assertJsonPath('data.status', 'ready');
                $response->assertJsonPath('data.duration_ms', 100000);
                Storage::disk('s3')->assertExists(["video/$id.mp4", "video/$id.jpg"]);
                if ($duration !== '127.500') {
                    continue;
                }
                $payload = ['client_id' => Str::uuid(), 'video_id' => $id, 'caption' => 'My #Video'];
                $reel = $this->postJson('/api/v1/reels', $payload)->assertCreated()->assertJsonPath('data.durationMs', 100000)->json('data.id');
                $path = '/api/v1/reels/'.$reel;
                $this->getJson('/api/v1/me/reels')->assertOk()->assertJsonPath('data.0.id', $reel);
                $this->getJson('/api/v1/users/'.$owner->refresh()->public_id.'/reels')->assertOk()->assertJsonPath('data.0.id', $reel);
                $this->getJson('/api/v1/reels')->assertJsonPath('data.0.hashtags.0', 'video');
                $this->patchJson($path, ['caption' => 'Edited'])->assertOk();
                foreach (['like', 'repost', 'bookmark'] as $action) {
                    $this->putJson($path.'/'.$action)->assertOk();
                }
                $this->getJson('/api/v1/me/bookmarks/reels')->assertJsonPath('data.0.saved', true);
                $this->postJson($path.'/views', ['watched_ms' => 200])->assertJsonPath('data.views', 1);
                $this->postJson($path.'/views', ['watched_ms' => 100])->assertJsonPath('data.views', 1);
                $comment = $this->postJson($path.'/comments', ['body' => 'Nice', 'client_id' => Str::uuid()])->assertOk()->json('data.id');
                $this->putJson('/api/v1/reel-comments/'.$comment.'/like')->assertJsonPath('data.likes', 1);
                $this->getJson($path.'/comments')->assertJsonPath('data.0.reel_id', $reel);
                $this->getJson($path)->assertOk()->assertJsonPath('data.id', $reel);
                $this->getJson('/api/v1/me/reposts/reels')->assertJsonPath('data.0.id', $reel);
                $this->getJson($path.'/likes')->assertOk()->assertJsonCount(1, 'data');
                $this->putJson($path.'/interest', ['value' => 'more'])->assertOk();
                $this->deleteJson($path.'/interest')->assertOk();
                $share = ['client_id' => Str::uuid()];
                $this->postJson($path.'/shares', $share)->assertJsonPath('data.count', 1);
                $this->postJson($path.'/shares', $share)->assertJsonPath('data.count', 1);
                foreach (['like', 'bookmark', 'repost'] as $action) {
                    $this->deleteJson($path.'/'.$action)->assertJsonPath('data.active', false);
                }
                $target = '/api/v1/reel-comments/'.$comment;
                $this->deleteJson($target.'/like')->assertJsonPath('data.likes', 0);
                $this->patchJson($target, ['body' => 'Updated'])->assertJsonPath('data.body', 'Updated')->assertJsonPath('data.owned', true);
                $this->deleteJson($target)->assertNoContent();
                $this->getJson($path.'/comments')->assertJsonCount(0, 'data');
                $this->deleteJson($path)->assertNoContent();
            } finally {
                unlink($clipPath);
            }
        }
    }
}
