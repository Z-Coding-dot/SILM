<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Reel extends Content
{
    public function hashtags(): BelongsToMany
    {
        return $this->belongsToMany(Hashtag::class, 'reel_hashtags');
    }

    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'reel_media')->withPivot('role', 'position')->orderByPivot('position');
    }
}
