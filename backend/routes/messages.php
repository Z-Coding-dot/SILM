<?php

use App\Http\Controllers\ConversationController;
use App\Http\Controllers\MessageController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('conversations')->group(function () {
    Route::get('/', [ConversationController::class, 'index']);
    Route::get('unread', [ConversationController::class, 'unread']);
    Route::post('/', [ConversationController::class, 'store']);
    Route::prefix('{thread}')->middleware('can:view,thread')->whereUuid('thread')->group(function () {
        Route::put('archive', [ConversationController::class, 'archive']);
        Route::get('messages', [MessageController::class, 'index']);
        Route::get('messages/{message}', [MessageController::class, 'show'])->whereUuid('message');
        Route::delete('messages/{message}', [MessageController::class, 'destroy'])->whereUuid('message');
        Route::post('messages', [MessageController::class, 'store']);
        Route::put('read', [MessageController::class, 'read']);
        Route::post('typing', [MessageController::class, 'typing']);
    });
});
