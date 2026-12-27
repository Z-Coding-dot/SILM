<?php

use App\Models\Conversation;
use App\Models\User;
use Illuminate\Support\Facades\Broadcast;
use Illuminate\Support\Str;

Broadcast::channel('users.{id}', fn (User $user, string $id) => $user->public_id === $id, ['guards' => ['sanctum']]);
Broadcast::channel('conversations.{id}', function (User $user, string $id) {
    if (! Str::isUuid($id)) {
        return false;
    }
    $thread = Conversation::find($id);

    return $thread && $user->can('view', $thread);
}, ['guards' => ['sanctum']]);
Broadcast::channel('online.{id}', function (User $user, string $id) {
    if (! Str::isUuid($id) || ! $user->settings?->show_activity) {
        return false;
    }
    $thread = Conversation::find($id);

    return $thread && $user->can('view', $thread) ? ['id' => $user->public_id] : false;
}, ['guards' => ['sanctum']]);
