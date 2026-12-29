<?php

namespace App\Http\Controllers;

use App\Http\Requests\IdentityRequest;
use App\Http\Resources\AccountResource;
use App\Models\User;
use App\Services\BrowserIdentity;
use App\Services\IdentityVerifier;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class IdentityController extends Controller
{
    public function __construct(private IdentityVerifier $verifier) {}

    public function start(Request $request, string $provider, BrowserIdentity $flow)
    {
        $request->validate(['web' => 'required|boolean']);

        return response()->json(['data' => $flow->begin($provider, $request->boolean('web'), $this->verifier)])->header('Cache-Control', 'no-store');
    }

    public function callback(Request $request, string $provider, BrowserIdentity $flow)
    {
        $state = $request->input('state');
        $code = $request->input('code');
        abort_unless(is_string($state) && preg_match('/^[a-zA-Z0-9]{64}$/D', $state) && ($code === null || is_string($code) && strlen($code) <= 4096), 400);

        return redirect()->away($flow->callback($provider, $state, $code), 303)->header('Cache-Control', 'no-store')->header('Referrer-Policy', 'no-referrer');
    }

    public function nonce(string $provider)
    {
        return response()->json(['data' => ['nonce' => $this->verifier->nonce($provider)]]);
    }

    public function exchange(IdentityRequest $request, string $provider, BrowserIdentity $flow)
    {
        $claims = $request->filled('ticket') ? $flow->redeem($provider, $request->validated('proof'), $request->validated('ticket'), $this->verifier) : $this->verifier->verify($provider, $request->validated('identity_token'), $request->validated('nonce'));
        $linking = $request->routeIs('link-identity');
        try {
            $user = DB::transaction(function () use ($provider, $claims, $request, $linking) {
                $identity = ['provider' => $provider, 'subject' => $claims->sub];
                $existing = DB::table('identities')->where($identity)->first();
                if ($existing) {
                    abort_if($linking && $existing->user_id !== $request->user()->id, 409, 'Already linked.');

                    return User::findOrFail($existing->user_id);
                }
                if ($linking) {
                    $user = $request->user();
                } else {
                    abort_unless(in_array($claims->email_verified ?? null, [true, 'true'], true) && filter_var($claims->email ?? null, FILTER_VALIDATE_EMAIL), 422, 'Sign in first to link this account.');
                    $email = strtolower($claims->email);
                    abort_if(User::withTrashed()->where('email', $email)->exists(), 409, 'Sign in first to link this account.');
                    $request->validate(['name' => 'required', 'username' => 'required', 'accepted' => 'required|accepted']);
                    $user = new User(['email' => $email, 'name' => $request->validated('name'), 'password' => Str::random(64)]);
                    $user->username = strtolower($request->validated('username'));
                    $user->email_verified_at = now();
                    $user->save();
                    $user->profile()->create();
                    $user->settings()->create();
                    $user->preferences()->create();
                    $user->refresh();
                }
                DB::table('identities')->insert($identity + ['user_id' => $user->id, 'created_at' => now(), 'updated_at' => now()]);

                return $user;
            });
        } catch (UniqueConstraintViolationException) {
            abort(409, 'Identity or username already in use.');
        }
        if ($linking) {
            return response()->noContent();
        }
        $expires = now()->addDays(30);

        return response()->json(['data' => ['user' => new AccountResource($user), 'token' => $user->createToken('mobile', ['mobile'], $expires)->plainTextToken, 'expires_at' => $expires]]);
    }
}
