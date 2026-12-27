<?php

use App\Http\Controllers\StoryController;
use App\Http\Controllers\StoryReplyController;
use Illuminate\Support\Facades\Route;

Route::pattern('story', '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}');
Route::controller(StoryController::class)->group(function () {
    Route::get('stories', 'index');
    Route::get('stories/{story}', 'show');
    Route::get('users/{person:public_id}/stories', 'index');
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('stories', 'store');
        Route::delete('stories/{story}', 'destroy');
        Route::put('stories/{story}/view', 'interact')->name('story.view');
        Route::put('stories/{story}/like', 'interact');
        Route::delete('stories/{story}/like', 'interact');
    });
});
Route::post('stories/{story}/replies', StoryReplyController::class)->middleware('auth:sanctum');
