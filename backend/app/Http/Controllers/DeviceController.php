<?php

namespace App\Http\Controllers;

use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DeviceController extends Controller
{
    public function register(Request $request)
    {
        $input = $request->validate(['id' => 'required|uuid', 'expo_token' => ['required', 'string', 'max:255', 'regex:/^Expo(?:nent)?PushToken\[[A-Za-z0-9_-]+\]$/D']]);
        $user = $request->user();
        $input['access_token_id'] = $user->currentAccessToken()->getKey();
        try {
            DB::transaction(function () use ($input, $user) {
                $existing = DB::table('user_devices')->where('id', $input['id'])->lockForUpdate()->first();
                if ($existing) {
                    abort_unless($existing->user_id === $user->id, 409, 'Device already registered.');
                    DB::table('user_devices')->where('id', $input['id'])->update(['access_token_id' => $input['access_token_id'], 'expo_token' => $input['expo_token'], 'updated_at' => now()]);
                } else {
                    DB::table('user_devices')->insert($input + ['user_id' => $user->id, 'created_at' => now(), 'updated_at' => now()]);
                }
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'Device already registered.');
        }

        return response()->json(['data' => ['id' => $input['id']]]);
    }

    public function destroy(Request $request, string $device)
    {
        DB::table('user_devices')->where('id', $device)->where('user_id', $request->user()->id)->delete();

        return response()->noContent();
    }
}
