<?php

namespace App\Services;

use App\Http\Resources\AccountResource;
use App\Models\User;
use App\Notifications\AccountCode;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AccountCodes
{
    public function issue(?User $user, string $purpose): string
    {
        $id = (string) Str::uuid();
        $code = sprintf('%06d', random_int(0, 999999));
        $digest = Hash::make($code);
        if ($user) {
            DB::table('auth_challenges')->upsert([['id' => $id, 'user_id' => $user->id, 'purpose' => $purpose,
                'digest' => $digest, 'expires_at' => now()->addMinutes(10), 'attempts' => 0, 'created_at' => now(), 'updated_at' => now()]], ['user_id', 'purpose']);
            DB::afterCommit(fn () => $user->notify(new AccountCode($code, $purpose)));
        }

        return $id;
    }

    public function resend(string $id): string
    {
        $row = DB::table('auth_challenges')->where('id', $id)->where('expires_at', '>', now())->whereIn('purpose', ['email', 'reset'])->first();

        return $this->issue($row ? User::find($row->user_id) : null, $row?->purpose ?? 'reset');
    }

    public function verify(string $id, string $code): array
    {
        $result = DB::transaction(function () use ($id, $code) {
            $row = DB::table('auth_challenges')->where('id', $id)->where('expires_at', '>', now())->where('attempts', '<', 5)->whereIn('purpose', ['email', 'reset'])->lockForUpdate()->first();
            if (! $row) {
                return null;
            }
            if (! Hash::check($code, $row->digest)) {
                DB::table('auth_challenges')->where('id', $id)->increment('attempts');

                return null;
            }
            $user = User::findOrFail($row->user_id);
            DB::table('auth_challenges')->where('id', $id)->delete();
            if ($row->purpose === 'email') {
                $user->markEmailAsVerified();

                $expires = now()->addDays(30);

                return ['verified' => true, 'user' => new AccountResource($user), 'token' => $user->createToken('mobile', ['mobile'], $expires)->plainTextToken, 'expires_at' => $expires];
            }
            $grant = (string) Str::uuid();
            DB::table('auth_challenges')->upsert([['user_id' => $user->id, 'id' => $grant, 'purpose' => 'grant', 'digest' => '',
                'expires_at' => now()->addMinutes(5), 'created_at' => now(), 'updated_at' => now()]], ['user_id', 'purpose']);

            return ['grant' => $grant];
        });

        return $result ?? throw ValidationException::withMessages(['code' => 'Invalid or expired code.']);
    }

    public function reset(string $grant, string $password): void
    {
        DB::transaction(function () use ($grant, $password) {
            $row = DB::table('auth_challenges')->where('id', $grant)->where('purpose', 'grant')->where('expires_at', '>', now())->lockForUpdate()->first();
            if (! $row) {
                throw ValidationException::withMessages(['grant' => 'Request another code.']);
            }
            $user = User::findOrFail($row->user_id);
            $user->forceFill(['password' => $password, 'remember_token' => Str::random(60)])->save();
            $user->tokens()->delete();
            DB::table('sessions')->where('user_id', $user->id)->delete();
            DB::table('auth_challenges')->where('user_id', $user->id)->whereIn('purpose', ['reset', 'grant'])->delete();
        });
    }
}
