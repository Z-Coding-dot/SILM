<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\DeviceController;
use App\Http\Controllers\PresenceController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::put('me/presence', PresenceController::class);
    Route::get('me/realtime', function (Request $request) {
        $reverb = config('broadcasting.connections.reverb');

        return ['data' => ['show_activity' => (bool) $request->user()->settings?->show_activity, 'user_id' => $request->user()->public_id, 'key' => config('broadcasting.default') === 'reverb' ? $reverb['key'] : null, 'port' => (int) $reverb['options']['port']]];
    });
    Route::get('notifications', [ActivityController::class, 'index']);
    Route::put('notifications/read-all', [ActivityController::class, 'read']);
    Route::put('notifications/{notification}/read', [ActivityController::class, 'read'])->whereUuid('notification');
    Route::delete('notifications/{notification}', [ActivityController::class, 'destroy'])->whereUuid('notification');
    Route::put('me/devices', [DeviceController::class, 'register']);
    Route::delete('me/devices/{device}', [DeviceController::class, 'destroy'])->whereUuid('device');
});
