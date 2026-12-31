<?php

namespace App\Http\Resources;

use App\Models\Post;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Post */
class PostResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $urls = $this->media->map(fn ($item) => Storage::disk('s3')->temporaryUrl($item->object_key, now()->addMinutes(5)));

        return ['id' => $this->id, 'author' => new PersonResource($this->author), 'caption' => $this->caption, 'place' => $this->place, 'audience' => $this->audience, 'created_at' => $this->created_at, 'photoRatio' => $this->photo_ratio, 'images' => $urls, 'image' => $urls->first(),
            'views' => (int) $this->views, 'likes' => $this->likes, 'comments' => $this->comments, 'saves' => $this->bookmarks, 'shares' => $this->shares, 'reposts' => $this->reposts,
            'relationship' => $this->viewer_relationship ?? 'none', 'owned' => $request->user('sanctum')?->id === $this->user_id, 'interest' => $this->viewer_interest, 'reported' => (bool) $this->viewer_reported,
            'liked' => (bool) $this->viewer_likes, 'saved' => (bool) $this->viewer_bookmarks, 'reposted' => (bool) $this->viewer_reposts];
    }
}
