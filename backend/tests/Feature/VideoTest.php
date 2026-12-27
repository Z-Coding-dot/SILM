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

    public function test_exact_boundary_with_real_video(): void
    {
        Queue::fake();
        Storage::fake('s3');
        $owner = User::factory()->create();
        $owner->settings()->create();
        $this->withToken($owner->createToken('phone')->plainTextToken);
        foreach (['100.000' => 'ready', '100.040' => 'rejected'] as $duration => $expected) {
            $clipPath = tempnam(sys_get_temp_dir(), 'clip');
            try {
                (new Process([config('video.encoder'), '-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=64x64:r=25:d='.$duration, '-c:v', 'libx264', '-f', 'mp4', $clipPath]))->mustRun();
                $file = new UploadedFile($clipPath, 'clip.mp4', 'video/mp4', null, true);
                $id = $this->postJson('/api/v1/media/videos', ['file' => $file, 'purpose' => 'reel', 'duration_ms' => 1])->assertAccepted()->json('data.id');
                Queue::assertPushed(ProcessVideo::class, fn ($job) => $job->id === $id);
                $this->getJson('/api/v1/media/'.$id)->assertJsonPath('data.url', null);
                app()->call([new ProcessVideo($id), 'handle']);
                $response = $this->getJson('/api/v1/media/'.$id)->assertOk()->assertJsonPath('data.status', $expected);
                if ($expected === 'ready') {
                    $response->assertJsonPath('data.duration_ms', 100000);
                    Storage::disk('s3')->assertExists(["video/$id.mp4", "video/$id.jpg"]);
                    $payload = ['client_id' => Str::uuid(), 'video_id' => $id, 'caption' => 'My #Video'];
                    $reel = $this->postJson('/api/v1/reels', $payload)->assertCreated()->assertJsonPath('data.durationMs', 100000)->json('data.id');
                    $path = '/api/v1/reels/'.$reel;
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
                    $this->deleteJson($path)->assertNoContent();
                } else {
                    $this->postJson('/api/v1/reels', ['client_id' => Str::uuid(), 'video_id' => $id])->assertUnprocessable();
                    $response->assertJsonPath('data.url', null);
                }
            } finally {
                unlink($clipPath);
            }
        }
    }
}
