<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

abstract class Content extends Model
{
    use HasUuids, SoftDeletes;

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function scopeVisibleTo(Builder $query, ?User $viewer): Builder
    {
        if ($this instanceof Story) {
            $query->where('expires_at', '>', now());
        }
        $id = $viewer?->id;

        return $query->whereHas('author', function (Builder $author) use ($id) {
            if ($id) {
                $author->whereDoesntHave('blocked', fn ($q) => $q->whereKey($id))
                    ->whereDoesntHave('blockedBy', fn ($q) => $q->whereKey($id));
            }
            $author->where(function ($allowed) use ($id) {
                $allowed->where(function ($public) {
                    $public->where('audience', 'Everyone')->whereHas('settings', fn ($q) => $q->where('private_account', false));
                });
                if ($id) {
                    $allowed->orWhere('users.id', $id)->orWhereHas('followers', fn ($q) => $q->whereKey($id));
                }
            });
        });
    }
}
