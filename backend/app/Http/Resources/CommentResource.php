<?php

namespace App\Http\Resources;

use App\Models\PostComment;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PostComment */
class CommentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return ['id' => $this->id, 'owned' => $request->user('sanctum')?->id === $this->user_id, 'author' => new PersonResource($this->author), 'body' => $this->body, 'parent_id' => $this->parent_id, 'post_id' => $this->post_id ?? null, 'reel_id' => $this->reel_id ?? null, 'created_at' => $this->created_at, 'likes' => $this->likes, 'liked' => (bool) $this->liked];
    }
}
