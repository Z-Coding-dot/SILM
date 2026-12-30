<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PresenceController extends Controller
{
    public function __invoke(Request $request)
    {
        $input = $request->validate(['active' => 'required|boolean', 'peers' => 'sometimes|array|max:100', 'peers.*' => 'uuid']);
        $user = $request->user();
        $key = 'presence:'.$user->currentAccessToken()->getKey();
        if (! $input['active'] || ! $user->settings?->show_activity) {
            Cache::forget($key);

            return ['data' => []];
        }
        Cache::put($key, true, 35);
        if (empty($input['peers'])) {
            return ['data' => []];
        }

        // Restrict lookups to visible peers in a shared direct conversation.
        $threads = DB::table('conversation_participants')->where('user_id', $user->id)->select('conversation_id');
        $peers = User::visibleTo($user)->whereIn('public_id', $input['peers'])
            ->where('id', '<>', $user->id)
            ->whereHas('settings', fn ($query) => $query->where('show_activity', true))
            ->whereIn('id', DB::table('conversation_participants')->whereIn('conversation_id', $threads)->select('user_id'))
            ->pluck('public_id', 'id');
        $tokens = DB::table('personal_access_tokens')->where('tokenable_type', $user->getMorphClass())
            ->whereIn('tokenable_id', $peers->keys())->where(fn ($q) => $q->whereNull('expires_at')->orWhere('expires_at', '>', now()))
            ->pluck('tokenable_id', 'id');
        $keys = $tokens->keys()->map(fn ($id) => 'presence:'.$id)->all();
        $active = $keys ? Cache::many($keys) : [];

        return ['data' => $tokens->filter(fn ($uid, $id) => ! empty($active['presence:'.$id]))
            ->map(fn ($uid) => $peers[$uid])->unique()->values()->all()];
    }
}
