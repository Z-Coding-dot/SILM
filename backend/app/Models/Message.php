<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Message extends Model
{
    use HasUuids;

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $table = 'messages';

    public function attachments(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'message_attachments');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
