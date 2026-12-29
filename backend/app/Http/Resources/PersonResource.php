<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin User */
class PersonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $avatar = $this->profile?->avatar;

        return ['id' => $this->public_id, 'name' => $this->name, 'handle' => $this->username,
            'relationship' => $this->when(array_key_exists('viewer_relationship', $this->resource->getAttributes()), fn () => $this->viewer_relationship ?? 'none'),
            'verified' => $this->profile?->verified_at !== null,
            'avatar' => $avatar && $avatar->user_id === $this->id && $avatar->purpose === 'avatar' && $avatar->status === 'ready'
                ? Storage::disk('s3')->temporaryUrl($avatar->object_key, now()->addMinutes(5)) : null];
    }
}
