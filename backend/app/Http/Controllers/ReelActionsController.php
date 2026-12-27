<?php

namespace App\Http\Controllers;

use App\Models\Reel;

class ReelActionsController extends PostActionsController
{
    protected string $kind = 'reel';

    protected string $model = Reel::class;
}
