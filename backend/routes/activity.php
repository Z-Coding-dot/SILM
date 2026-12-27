<?php

use App\Http\Controllers\ActivityController;
use App\Http\Controllers\DeviceController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->group(function () {
    Route::get('notifications', [ActivityController::class, 'index']);
    Route::put('notifications/read-all', [ActivityController::class, 'read']);
    Route::put('notifications/{notification}/read', [ActivityController::class, 'read'])->whereUuid('notification');
    Route::delete('notifications/{notification}', [ActivityController::class, 'destroy'])->whereUuid('notification');
    Route::put('me/devices', [DeviceController::class, 'register']);
    Route::delete('me/devices/{device}', [DeviceController::class, 'destroy'])->whereUuid('device');
});
