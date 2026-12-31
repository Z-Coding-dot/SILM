<?php

use App\Http\Controllers\ReelActionsController;
use App\Http\Controllers\ReelCommentController;
use App\Http\Controllers\ReelController;
use Illuminate\Support\Facades\Route;

Route::pattern('reel', '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}');
Route::controller(ReelController::class)->group(function () {
    Route::get('reels', 'index');
    Route::get('users/{person:public_id}/reels', 'index');
    Route::get('reels/{reel}', 'show');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me/reels', 'index')->name('mine.reels');
        Route::get('me/bookmarks/reels', 'index')->name('saved.reels');
        Route::get('me/reposts/reels', 'index')->name('reposted.reels');
        Route::post('reels', 'store');
        Route::patch('reels/{reel}', 'update');
        Route::delete('reels/{reel}', 'destroy');
        Route::post('reels/{reel}/views', 'view');
    });
});
Route::controller(ReelActionsController::class)->group(function () {
    Route::get('reels/{reel}/likes', 'likes');
    Route::middleware('auth:sanctum')->group(function () {
        foreach (['like', 'bookmark', 'repost'] as $action) {
            Route::put('reels/{reel}/'.$action, 'change')->name('reels.'.$action);
            Route::delete('reels/{reel}/'.$action, 'change')->name('reels.un'.$action);
        }
        Route::put('reels/{reel}/interest', 'change')->name('reels.interest');
        Route::delete('reels/{reel}/interest', 'change')->name('reels.clear');
        Route::post('reels/{reel}/shares', 'change')->name('reels.share');
    });
});
Route::controller(ReelCommentController::class)->group(function () {
    Route::get('reels/{reel}/comments', 'index');
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('reels/{reel}/comments', 'store');
        Route::patch('reel-comments/{comment}', 'update');
        Route::delete('reel-comments/{comment}', 'destroy');
        Route::put('reel-comments/{comment}/like', 'like');
        Route::delete('reel-comments/{comment}/like', 'like');
    });
});
