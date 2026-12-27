<?php

namespace App\Services;

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class DirectThreads
{
    public function resolve(User $actor, User $peer): Conversation
    {
        abort_if($actor->is($peer), 422, 'Select another account.');

        return DB::transaction(function () use ($actor, $peer) {
            $ids = [$actor->id, $peer->id];
            sort($ids);
            abort_unless(User::whereKey($ids)->orderBy('id')->lockForUpdate()->get()->count() === 2, 404);
            abort_unless(User::visibleTo($actor)->whereKey($peer)->exists(), 404);
            $key = implode(':', $ids);
            $existing = Conversation::where('direct_key', $key)->first();
            if ($existing) {
                abort_unless($existing->participants()->whereKey($ids)->count() === 2, 403);

                return $existing;
            }
            abort_unless($peer->settings?->message_requests || $peer->following()->whereKey($actor)->exists(), 403, 'Message requests are disabled.');
            $thread = Conversation::forceCreate(['direct_key' => $key]);
            $thread->participants()->attach($ids);

            return $thread;
        }, 3);
    }
}
