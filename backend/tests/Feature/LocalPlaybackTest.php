<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class LocalPlaybackTest extends TestCase
{
    public function test_signed_local_video_supports_player_probes_and_seeking(): void
    {
        $disk = Storage::disk('local');
        $path = 'video/'.Str::uuid().'.mp4';
        $this->assertTrue($disk->put($path, '0123456789'));

        try {
            $url = $disk->temporaryUrl($path, now()->addMinute());
            $this->get($url, ['Range' => 'bytes=0-1'])
                ->assertStatus(206)
                ->assertHeader('Content-Type', 'video/mp4')
                ->assertHeader('Accept-Ranges', 'bytes')
                ->assertHeader('Content-Length', '2')
                ->assertHeader('Content-Range', 'bytes 0-1/10');
            $this->get($url, ['Range' => 'bytes=4-7'])
                ->assertStatus(206)->assertHeader('Content-Range', 'bytes 4-7/10');
            $this->get($url, ['Range' => 'bytes=10-'])->assertStatus(416);
            $this->get($url)->assertOk()->assertHeader('Content-Length', '10');
            $this->get(strtok($url, '?'), ['Range' => 'bytes=0-1'])->assertForbidden();
        } finally {
            $disk->delete($path);
        }
    }
}
