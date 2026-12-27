<?php

namespace App\Http\Controllers;

use App\Models\Reel;
use App\Models\ReelComment;

class ReelCommentController extends PostCommentController
{
    protected string $kind = 'reel';

    protected string $model = Reel::class;

    protected string $comments = ReelComment::class;

    protected string $likesTable = 'reel_comment_likes';
}
