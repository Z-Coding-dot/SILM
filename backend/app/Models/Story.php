<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Story extends Content
{
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'story_media')->withPivot('role', 'position')->orderByPivot('position');
    }
}
