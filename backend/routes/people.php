<?php

use App\Http\Controllers\PeopleController;
use Illuminate\Support\Facades\Route;

Route::pattern('person', '[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}');
Route::get('users/{person:public_id}', [PeopleController::class, 'show']);
Route::middleware('auth:sanctum')->controller(PeopleController::class)->group(function () {
    Route::get('users/{person:public_id}/followers', 'connections')->name('people.followers');
    Route::get('users/{person:public_id}/following', 'connections')->name('people.following');
    Route::get('me/follow-requests', 'requests');
    Route::get('me/blocks', 'blocks');
    Route::put('users/{person:public_id}/follow', 'change')->name('follow');
    Route::delete('users/{person:public_id}/follow', 'change')->name('unfollow');
    Route::put('users/{person:public_id}/block', 'change')->name('block');
    Route::delete('users/{person:public_id}/block', 'change')->name('unblock');
    Route::put('me/follow-requests/{person:public_id}', 'change')->name('accept');
    Route::delete('me/follow-requests/{person:public_id}', 'change')->name('reject');
});
