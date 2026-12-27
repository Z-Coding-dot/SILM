<?php

namespace App\Jobs;

use App\Models\Media;
use App\Services\VideoProcessor;
use DomainException;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

class ProcessVideo implements ShouldQueue
{
    use Queueable;

    public int $timeout = 600;

    public int $tries = 2;

    public bool $failOnTimeout = true;

    public function __construct(public string $id) {}

    public function handle(VideoProcessor $processor): void
    {
        $media = Media::whereIn('purpose', ['reel', 'story_video'])->where('status', 'pending')->find($this->id);
        if (! $media) {
            return;
        }
        $storage = Storage::disk('s3');
        $dir = storage_path('app/private/work/'.Str::uuid());
        File::ensureDirectoryExists($dir, 0700);
        $source = $media->object_key;
        $video = "video/{$media->id}.mp4";
        $thumb = "video/{$media->id}.jpg";
        try {
            $stream = $storage->readStream($source);
            if (! $stream) {
                throw new \RuntimeException('Video unavailable.');
            }
            try {
                if (file_put_contents("$dir/input", $stream) !== $media->bytes) {
                    throw new \RuntimeException('Incomplete video.');
                }
            } finally {
                fclose($stream);
            }
            $duration = $processor->encode("$dir/input", "$dir/output.mp4", "$dir/cover.jpg", $media->purpose === 'reel');
            foreach ([$video => "$dir/output.mp4", $thumb => "$dir/cover.jpg"] as $key => $path) {
                $file = fopen($path, 'rb');
                try {
                    if (! $storage->put($key, $file, 'private')) {
                        throw new \RuntimeException('Storage unavailable.');
                    }
                } finally {
                    if (is_resource($file)) {
                        fclose($file);
                    }
                }
            }
            $media->forceFill(['duration_ms' => $duration, 'bytes' => filesize("$dir/output.mp4"), 'mime' => 'video/mp4', 'object_key' => $video, 'variants' => ['thumbnail' => $thumb], 'status' => 'ready'])->save();
            $storage->delete($source);
        } catch (DomainException $e) {
            $media->forceFill(['status' => 'rejected', 'variants' => ['reason' => $e->getMessage()]])->save();
            $storage->delete($source);
        } finally {
            File::deleteDirectory($dir);
        }
    }

    public function failed(?Throwable $error): void
    {
        Media::whereKey($this->id)->where('status', 'pending')->update(['status' => 'failed']);
    }
}
