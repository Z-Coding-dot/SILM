<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\DB;

class Relationships
{
    public function change(User $actor, User $target, string $action): string
    {
        abort_if($actor->is($target), 422, 'Choose another account.');

        return DB::transaction(function () use ($actor, $target, $action) {
            $ids = [$actor->id, $target->id];
            abort_unless(User::whereKey($ids)->orderBy('id')->lockForUpdate()->get()->count() === 2, 404);
            $out = ['user_id' => $actor->id, 'target_id' => $target->id];
            $in = ['user_id' => $target->id, 'target_id' => $actor->id];
            $time = ['created_at' => now(), 'updated_at' => now()];
            $blocks = DB::table('blocks');
            if ($action === 'block') {
                $blocks->insertOrIgnore($out + $time);
                DB::table('follows')->where($out)->orWhere($in)->delete();
                DB::table('notifications')->where(['user_id' => $actor->id, 'actor_id' => $target->id])
                    ->orWhere(['user_id' => $target->id, 'actor_id' => $actor->id])->delete();

                return 'blocked';
            }
            if ($action === 'unblock') {
                $blocks->where($out)->delete();

                return 'none';
            }
            abort_if($blocks->where($out)->orWhere($in)->exists(), 404);
            $follows = DB::table('follows');
            if ($action === 'unfollow') {
                $follows->where($out)->delete();
                $this->clearRequest($target, $actor);

                return 'none';
            }
            if ($action === 'accept' || $action === 'reject') {
                $request = $follows->where($in)->lockForUpdate()->first();
                abort_unless($request, 404);
                if ($request->accepted_at) {
                    abort_if($action === 'reject', 409, 'Already accepted.');

                    return 'accepted';
                }
                $this->clearRequest($actor, $target);
                if ($action === 'reject') {
                    $follows->delete();

                    return 'rejected';
                }
                $follows->update(['accepted_at' => now(), 'updated_at' => now()]);
                $this->notify($target, $actor, 'follow_accepted');

                return 'accepted';
            }
            abort_unless($action === 'follow', 404);
            $edge = $follows->where($out)->first();
            if ($edge) {
                return $edge->accepted_at ? 'following' : 'pending';
            }
            $private = $target->settings()->lockForUpdate()->firstOrFail()->private_account;
            DB::table('follows')->insert($out + $time + ['accepted_at' => $private ? null : now()]);
            $this->notify($target, $actor, $private ? 'follow_request' : 'follow');

            return $private ? 'pending' : 'following';
        }, 3);
    }

    private function clearRequest(User $recipient, User $actor): void
    {
        DB::table('notifications')->where(['user_id' => $recipient->id, 'actor_id' => $actor->id, 'kind' => 'follow_request'])->delete();
    }

    private function notify(User $recipient, User $actor, string $kind): void
    {
        Activity::record(['user_id' => $recipient->id, 'actor_id' => $actor->id, 'kind' => $kind, 'target_type' => 'user', 'target_id' => $actor->public_id]);
    }
}
