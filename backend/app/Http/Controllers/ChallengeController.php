<?php

namespace App\Http\Controllers;

use App\Http\Requests\ForgotRequest;
use App\Http\Requests\ResendRequest;
use App\Http\Requests\ResetRequest;
use App\Http\Requests\VerifyRequest;
use App\Models\User;
use App\Services\AccountCodes;

class ChallengeController extends Controller
{
    public function __construct(private AccountCodes $codes) {}

    public function forgot(ForgotRequest $request)
    {
        $contact = $request->validated('contact');
        $user = str_contains($contact, '@') ? User::where('email', $contact)->first() : User::where('phone', $contact)->whereNotNull('phone_verified_at')->whereNotNull('email_verified_at')->first();

        return response()->json(['data' => ['challenge' => $this->codes->issue($user, 'reset')]], 202);
    }

    public function resend(ResendRequest $request)
    {
        return response()->json(['data' => ['challenge' => $this->codes->resend($request->validated('challenge'))]], 202);
    }

    public function verify(VerifyRequest $request)
    {
        return response()->json(['data' => $this->codes->verify($request->validated('challenge'), $request->validated('code'))]);
    }

    public function reset(ResetRequest $request)
    {
        $this->codes->reset($request->validated('grant'), $request->validated('password'));

        return response()->noContent();
    }
}
