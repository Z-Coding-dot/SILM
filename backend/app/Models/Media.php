<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Media extends Model
{
    use HasUuids;

    protected function casts(): array
    {
        return ['variants' => 'array', 'bytes' => 'integer', 'duration_ms' => 'integer'];
    }

    protected $table = 'media';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
