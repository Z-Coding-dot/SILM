<?php

namespace App\Http\Resources;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

/** @mixin User */
class AccountResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $avatar = $this->profile?->avatar;

        return ['avatar' => $avatar && $avatar->user_id === $this->id && $avatar->status === 'ready' && $avatar->purpose === 'avatar' ? Storage::disk('s3')->temporaryUrl($avatar->object_key, now()->addMinutes(5)) : null, 'id' => $this->public_id, 'name' => $this->name, 'username' => $this->username, 'email' => $this->email, 'avatar_id' => $this->profile?->avatar_id, 'location' => $this->profile?->location, 'bio' => $this->profile?->bio, 'verified' => $this->profile?->verified_at !== null];
    }
}
