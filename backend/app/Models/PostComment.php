<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class PostComment extends Model
{
    use HasUuids,SoftDeletes;

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
