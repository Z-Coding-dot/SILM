<?php

use App\Http\Controllers\AccountController;
use App\Http\Controllers\ChallengeController;
use App\Http\Controllers\DeleteAccountController;
use App\Http\Controllers\IdentityController;
use App\Http\Controllers\ImageUploadController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\SearchController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    require __DIR__.'/people.php';
    require __DIR__.'/posts.php';
    require __DIR__.'/stories.php';
    require __DIR__.'/reels.php';
    require __DIR__.'/messages.php';
    require __DIR__.'/activity.php';
    Route::get('search', SearchController::class);
    Route::get('health', fn () => response()->json(['data' => ['status' => 'ok']]));
    Route::get('users/availability', [AccountController::class, 'availability']);
    Route::prefix('auth')->middleware('throttle:account')->group(function () {
        Route::post('{provider}/start', [IdentityController::class, 'start'])->whereIn('provider', ['google', 'apple']);
        Route::get('{provider}/callback', [IdentityController::class, 'callback'])->where('provider', 'google');
        Route::post('{provider}/callback', [IdentityController::class, 'callback'])->where('provider', 'apple');
        Route::post('{provider}/nonce', [IdentityController::class, 'nonce'])->whereIn('provider', ['google', 'apple']);
        Route::post('{provider}', [IdentityController::class, 'exchange'])->whereIn('provider', ['google', 'apple']);
        Route::post('{provider}/link', [IdentityController::class, 'exchange'])->whereIn('provider', ['google', 'apple'])->middleware('auth:sanctum')->name('link-identity');
        Route::post('register', [AccountController::class, 'register']);
        Route::post('login', [AccountController::class, 'login']);
        Route::post('forgot-password', [ChallengeController::class, 'forgot']);
        Route::post('verify', [ChallengeController::class, 'verify']);
        Route::post('resend', [ChallengeController::class, 'resend']);
        Route::post('reset-password', [ChallengeController::class, 'reset']);
    });
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('me', [AccountController::class, 'me']);
        Route::delete('me', DeleteAccountController::class)->middleware('throttle:account');
        Route::post('media', ImageUploadController::class)->middleware('throttle:10,1');
        Route::patch('me', [ProfileController::class, 'update']);
        Route::get('me/preferences', [ProfileController::class, 'preferences']);
        Route::patch('me/preferences', [ProfileController::class, 'savePreferences']);
        Route::post('auth/logout', [AccountController::class, 'logout']);
    });
});
