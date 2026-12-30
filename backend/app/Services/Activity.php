<?php

namespace App\Services;

use App\Events\NotificationCreated;
use App\Jobs\ExpoDelivery;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class Activity
{
    public static function published(int $owner, string $type, string $id): void
    {
        self::record(['user_id' => $owner, 'actor_id' => $owner, 'kind' => 'published', 'target_type' => $type, 'target_id' => $id]);
    }

    public static function record(array $fields): void
    {
        $recipient = User::find($fields['user_id']);
        if (! $recipient || ! User::visibleTo($recipient)->whereKey($fields['actor_id'])->exists()) {
            return;
        }
        $id = DB::table('notifications')->insertGetId($fields);
        event(new NotificationCreated($recipient->public_id, $id, $fields['kind'], $fields['target_type']));
        if ($recipient->preferences?->push_notifications) {
            foreach (DB::table('user_devices')->where('user_id', $recipient->id)->pluck('id') as $device) {
                ExpoDelivery::dispatch($id, $device)->afterCommit();
            }
        }
    }
}
