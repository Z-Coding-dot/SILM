<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserSetting extends Model
{
    protected $primaryKey = 'user_id';

    public $incrementing = false;

    protected $table = 'user_settings';

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
