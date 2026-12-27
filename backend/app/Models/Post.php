<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Post extends Content
{
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'post_media')->withPivot('role', 'position')->orderByPivot('position');
    }
}
