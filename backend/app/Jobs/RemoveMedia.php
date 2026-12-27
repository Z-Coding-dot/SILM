<?php

namespace App\Jobs;

use App\Models\Media;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;

class RemoveMedia implements ShouldQueue
{
    use Queueable;

    public int $tries = 5;

    public int $backoff = 60;

    public function __construct(public string $id) {}

    public function handle(): void
    {
        $file = Media::where('status', 'deleting')->find($this->id);
        if (! $file) {
            return;
        }
        $keys = array_filter([$file->object_key, $file->variants['thumbnail'] ?? null]);
        if (! Storage::disk('s3')->delete($keys)) {
            throw new \RuntimeException('Could not delete media.');
        }
        $file->delete();
    }
}
