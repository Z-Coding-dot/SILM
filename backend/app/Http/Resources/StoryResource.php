<?php

namespace App\Http\Resources;

use App\Models\Story;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;

/** @mixin Story */
class StoryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $file = $this->media->first();
        $expiry = Carbon::parse($this->expires_at)->min(now()->addMinutes(5));

        return ['id' => $this->id, 'author' => new PersonResource($this->author), 'created_at' => $this->created_at, 'expires_at' => $this->expires_at,
            'video' => $file?->purpose === 'story_video' ? Storage::disk('s3')->temporaryUrl($file->object_key, $expiry) : null, 'image' => $file?->purpose === 'story' ? Storage::disk('s3')->temporaryUrl($file->object_key, $expiry) : null, 'caption' => $this->caption, 'place' => $this->place,
            'owned' => $request->user('sanctum')?->id === $this->user_id, 'duration_ms' => $file?->duration_ms, 'viewed' => (bool) $this->viewed, 'liked' => (bool) $this->liked];
    }
}
