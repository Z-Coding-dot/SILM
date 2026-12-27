<?php

namespace App\Http\Controllers;

use App\Http\Requests\AvailabilityRequest;
use App\Http\Requests\LoginRequest;
use App\Http\Requests\RegisterRequest;
use App\Http\Resources\AccountResource;
use App\Models\User;
use App\Services\AccountCodes;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    public function availability(AvailabilityRequest $request)
    {
        return response()->json(['data' => ['available' => User::withTrashed()->whereRaw('lower(username) = ?', [$request->validated('username')])->doesntExist()]]);
    }

    public function register(RegisterRequest $request, AccountCodes $codes)
    {
        try {
            $challenge = DB::transaction(function () use ($request, $codes) {
                $user = new User($request->safe()->only(['name', 'email', 'password']));
                $user->username = $request->validated('username');
                $user->save();
                $user->profile()->create();
                $user->settings()->create();
                $user->preferences()->create();

                return $codes->issue($user, 'email');
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['username' => 'Email or username already registered.']);
        }

        return response()->json(['data' => ['challenge' => $challenge]], 201);
    }

    public function login(LoginRequest $request, AccountCodes $codes)
    {
        $user = User::where('email', $request->validated('email'))->first();
        if (! $user || ! Hash::check($request->validated('password'), $user->password)) {
            throw ValidationException::withMessages(['email' => 'Invalid email or password.']);
        }
        if (! $user->hasVerifiedEmail()) {
            return response()->json(['data' => ['challenge' => $codes->issue($user, 'email')]], 202);
        }
        $expires = now()->addDays(30);

        return response()->json(['data' => ['user' => new AccountResource($user), 'token' => $user->createToken('mobile', ['mobile'], $expires)->plainTextToken, 'expires_at' => $expires]]);
    }

    public function me(Request $request): AccountResource
    {
        return new AccountResource($request->user());
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}
