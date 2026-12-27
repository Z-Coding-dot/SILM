<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationPreference extends Model
{
    protected $primaryKey = 'user_id';

    public $incrementing = false;

    protected $table = 'notification_preferences';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
