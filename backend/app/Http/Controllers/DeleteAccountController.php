<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class DeleteAccountController extends Controller
{
    public function __invoke(Request $request)
    {
        $data = $request->validate(['password' => 'required|string', 'confirm' => 'required|accepted']);
        $user = $request->user();
        if (! Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['password' => 'Invalid password.']);
        }
        DB::transaction(function () use ($user) {
            $user->tokens()->delete();
            foreach (['auth_challenges', 'user_devices', 'sessions'] as $table) {
                DB::table($table)->where('user_id', $user->id)->delete();
            }
            $user->delete();
        });

        return response()->noContent();
    }
}
