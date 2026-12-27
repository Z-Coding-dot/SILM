<?php

namespace App\Http\Controllers;

use App\Http\Requests\PreferencesRequest;
use App\Http\Requests\ProfileRequest;
use App\Http\Resources\AccountResource;
use App\Models\Media;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function update(ProfileRequest $request): AccountResource
    {
        $user = $request->user();
        try {
            DB::transaction(function () use ($user, $request) {
                if ($request->filled('avatar_id')) {
                    Media::where(['status' => 'ready', 'purpose' => 'avatar', 'user_id' => $user->id])->lockForUpdate()->findOrFail($request->validated('avatar_id'));
                }
                $user->forceFill($request->safe()->only(['name', 'username']))->save();
                $user->profile()->firstOrNew()->forceFill($request->safe()->only(['bio', 'location', 'avatar_id']))->save();
            });
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages(['username' => 'This username is taken.']);
        }

        return new AccountResource($user->refresh());
    }

    public function preferences(Request $request)
    {
        $user = $request->user()->load('settings', 'preferences');

        return response()->json(['data' => [
            'privateAccount' => $user->settings->private_account,
            'showActivity' => $user->settings->show_activity,
            'allowMentions' => $user->settings->allow_mentions,
            'messageRequests' => $user->settings->message_requests,
            'pushNotifications' => $user->preferences->push_notifications,
            'emailUpdates' => $user->preferences->email_updates,
        ]]);
    }

    public function savePreferences(PreferencesRequest $request)
    {
        $user = $request->user();
        DB::transaction(function () use ($user, $request) {
            $groups = ['settings' => ['privateAccount', 'showActivity', 'allowMentions', 'messageRequests'], 'preferences' => ['pushNotifications', 'emailUpdates']];
            foreach ($groups as $relation => $keys) {
                $fields = [];
                foreach ($request->safe()->only($keys) as $key => $value) {
                    $fields[Str::snake($key)] = (bool) $value;
                }
                if ($fields) {
                    $user->{$relation}()->update($fields);
                }
            }
        });

        return $this->preferences($request);
    }
}
