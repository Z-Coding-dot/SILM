<?php

namespace App\Policies;

use App\Models\Content;
use App\Models\User;

class ContentPolicy
{
    public function view(?User $user, Content $content): bool
    {
        return $content->newQuery()->visibleTo($user)->whereKey($content->id)->exists();
    }

    public function update(User $user, Content $content): bool
    {
        return $user->id === $content->user_id && $this->view($user, $content);
    }

    public function delete(User $user, Content $content): bool
    {
        return $user->id === $content->user_id;
    }
}
