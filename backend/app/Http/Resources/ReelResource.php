<?php

namespace App\Http\Resources;

use App\Models\Reel;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Reel */
class ReelResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $video = $this->media->firstWhere('pivot.role', 'video');
        $cover = $this->media->firstWhere('pivot.role', 'cover');
        $thumbnail = $cover?->object_key ?? $video->variants['thumbnail'] ?? null;
        $disk = Storage::disk('s3');

        return ['id' => $this->id, 'creator' => new PersonResource($this->author), 'caption' => $this->caption, 'place' => $this->place, 'audience' => $this->audience,
            'videoUri' => $video ? $disk->temporaryUrl($video->object_key, now()->addMinutes(10)) : null,
            'thumbnailUri' => $thumbnail ? $disk->temporaryUrl($thumbnail, now()->addMinutes(10)) : null,
            'durationMs' => $video?->duration_ms, 'audioTitle' => $this->audio_title, 'hashtags' => $this->hashtags->pluck('name'),
            'views' => $this->views, 'likes' => $this->likes, 'comments' => $this->comments, 'saves' => $this->bookmarks, 'shares' => $this->shares, 'reposts' => $this->reposts,
            'owned' => $request->user('sanctum')?->id === $this->user_id, 'relationship' => $this->viewer_relationship ?? 'none',
            'interest' => $this->viewer_interest, 'reported' => (bool) $this->viewer_reported,
            'liked' => (bool) $this->viewer_likes, 'saved' => (bool) $this->viewer_bookmarks, 'reposted' => (bool) $this->viewer_reposts];
    }
}
