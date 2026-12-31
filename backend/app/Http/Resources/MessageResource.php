<?php

namespace App\Http\Resources;

use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin Message */
class MessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $original = $this->original;

        return ['reply_to' => $original && $original->conversation_id === $this->conversation_id ? [
            'id' => $original->id,
            'mine' => $original->user_id === $request->user()->id,
            'body' => $original->body,
        ] : null, 'id' => $this->id, 'sender' => $this->user->public_id, 'mine' => $this->user_id === $request->user()->id, 'body' => $this->body, 'created_at' => $this->created_at,
            'read_at' => $this->read_at, 'post_id' => $this->visible_post, 'reel_id' => $this->visible_reel, 'story_id' => $this->story_id,
            'attachments' => $this->attachments->map(fn ($m) => ['mime' => $m->mime, 'url' => Storage::disk('s3')->temporaryUrl($m->object_key, now()->addMinutes(5))])];
    }
}
