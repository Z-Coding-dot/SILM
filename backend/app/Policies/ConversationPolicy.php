<?php

namespace App\Policies;

use App\Models\Conversation;
use App\Models\User;

class ConversationPolicy
{
    public function view(User $user, Conversation $conversation): bool
    {
        $ids = $conversation->participants()->visibleTo($user)->pluck('users.id');

        return $ids->count() === 2 && $ids->containsStrict($user->id);
    }
}
