<?php

namespace App\Http\Controllers;

use App\Http\Resources\PersonResource;
use App\Models\Post;
use App\Models\Reel;
use App\Models\Story;
use App\Models\User;
use App\Services\Activity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PostActionsController extends Controller
{
    protected string $kind = 'post';

    protected string $model = Post::class;

    public function likes(Request $request, string $post)
    {
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);
        $this->model::visibleTo($viewer)->findOrFail($post);

        return PersonResource::collection(User::visibleTo($viewer)->whereIn('id', DB::table($this->kind.'_likes')->select('user_id')->where($this->kind.'_id', $post))
            ->with('profile.avatar')->orderBy('public_id')->cursorPaginate(25));
    }

    public function change(Request $request, string $post)
    {
        $actor = $request->user();
        $action = str_replace('reels.', 'posts.', $request->route()->getName());
        $remove = $request->isMethod('delete');
        $table = match ($action) {
            'posts.like','posts.unlike' => $this->kind.'_likes',
            'posts.bookmark','posts.unbookmark' => $this->kind.'_bookmarks',
            'posts.repost','posts.unrepost' => $this->kind.'_reposts',
            'posts.interest','posts.clear' => $this->kind.'_interests',
            'posts.share' => $this->kind.'_shares',
        };
        $fields = ['user_id' => $actor->id, $this->kind.'_id' => $post];
        if ($action === 'posts.share') {
            $fields += $request->validate(['client_id' => 'required|uuid']);
        }
        if ($action === 'posts.interest') {
            $fields += $request->validate(['value' => 'required|in:more,less']);
        }

        return DB::transaction(function () use ($actor, $post, $table, $remove, $fields) {
            $record = $this->model::visibleTo($actor)->lockForUpdate()->findOrFail($post);
            if ($remove) {
                DB::table($table)->where($fields)->delete();
                if ($table === $this->kind.'_likes') {
                    DB::table('notifications')->where(['kind' => 'like', 'actor_id' => $actor->id, 'target_type' => $this->kind, 'target_id' => $post])->delete();
                }
            } elseif ($table === $this->kind.'_interests') {
                DB::table($table)->upsert([$fields + ['updated_at' => now()]], [$this->kind.'_id', 'user_id'], ['value', 'updated_at']);
            } else {
                $added = DB::table($table)->insertOrIgnore($fields);
                if ($added && $record->user_id !== $actor->id && $table === $this->kind.'_likes') {
                    Activity::record(['user_id' => $record->user_id, 'actor_id' => $actor->id, 'kind' => 'like', 'target_type' => $this->kind, 'target_id' => $post]);
                }
            }

            return response()->json(['data' => ['active' => ! $remove, 'count' => $table === $this->kind.'_interests' ? null : DB::table($table)->where($this->kind.'_id', $post)->count()]]);
        });
    }

    public function report(Request $request)
    {
        $data = $request->validate(['target_type' => 'required|in:post,user,reel,story', 'target_id' => 'required|uuid', 'reason' => 'nullable|string|max:500']);
        $actor = $request->user();
        $model = match ($data['target_type']) {
            'post' => Post::class,'reel' => Reel::class,'story' => Story::class,default => User::class
        };
        $owner = $model === User::class ? User::visibleTo($actor)->where('public_id', $data['target_id'])->firstOrFail()->id : $model::visibleTo($actor)->findOrFail($data['target_id'])->user_id;
        abort_if($owner === $actor->id, 422, 'Cannot report yourself.');
        $key = ['user_id' => $actor->id, 'target_type' => $data['target_type'], 'target_id' => $data['target_id']];
        DB::table('reports')->insertOrIgnore($key + ['reason' => $data['reason'] ?? null]);

        return response()->json(['data' => DB::table('reports')->where($key)->first(['id', 'status'])], 202);
    }
}
