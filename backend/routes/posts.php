<?php

use App\Http\Controllers\PostActionsController;
use App\Http\Controllers\PostCommentController;
use App\Http\Controllers\PostController;
use App\Http\Controllers\RemoveMediaController;
use App\Http\Controllers\VideoController;
use Illuminate\Support\Facades\Route;

Route::pattern('post', '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}');
Route::controller(PostController::class)->group(function () {
    Route::get('feed', 'index');
    Route::get('users/{person:public_id}/posts', 'index');
    Route::get('posts/{post}', 'show');
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me/posts', 'index')->name('posts.mine');
        Route::get('me/bookmarks', 'index')->name('posts.bookmarks');
        Route::get('me/reposts', 'index')->name('posts.reposts');
        Route::post('posts/{post}/views', 'view');
        Route::post('posts', 'store');
        Route::patch('posts/{post}', 'update');
        Route::delete('posts/{post}', 'destroy');
    });
});

Route::pattern('comment', '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}');
Route::controller(PostActionsController::class)->group(function () {
    Route::get('posts/{post}/likes', 'likes');
    Route::middleware('auth:sanctum')->group(function () {
        foreach (['like', 'bookmark', 'repost'] as $action) {
            Route::put('posts/{post}/'.$action, 'change')->name('posts.'.$action);
            Route::delete('posts/{post}/'.$action, 'change')->name('posts.un'.$action);
        }
        Route::put('posts/{post}/interest', 'change')->name('posts.interest');
        Route::delete('posts/{post}/interest', 'change')->name('posts.clear');
        Route::post('posts/{post}/shares', 'change')->name('posts.share');
        Route::post('reports', 'report')->middleware('throttle:10,1');
    });
});
Route::controller(PostCommentController::class)->group(function () {
    Route::get('posts/{post}/comments', 'index');
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('posts/{post}/comments', 'store');
        Route::patch('comments/{comment}', 'update');
        Route::delete('comments/{comment}', 'destroy');
        Route::put('comments/{comment}/like', 'like');
        Route::delete('comments/{comment}/like', 'like');
    });
});
Route::middleware('auth:sanctum')->group(function () {
    Route::post('media/reel-parts', [VideoController::class, 'part'])->name('reel.part');
    Route::post('media/videos', [VideoController::class, 'store'])->middleware('throttle:5,1');
    Route::get('media/{media}', [VideoController::class, 'show'])->whereUuid('media');
});
Route::delete('media/{media}', RemoveMediaController::class)->whereUuid('media')->middleware('auth:sanctum');
