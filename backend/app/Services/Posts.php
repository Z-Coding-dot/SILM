<?php

namespace App\Services;

use App\Models\Media;
use App\Models\Post;
use App\Models\Reel;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class Posts
{
    public function create(User $user, array $input): Post
    {
        return DB::transaction(function () use ($user, $input) {
            User::lockForUpdate()->findOrFail($user->id);
            $key = ['user_id' => $user->id, 'client_id' => $input['client_id']];
            $existing = Post::withTrashed()->where($key)->first();
            if ($existing) {
                abort_if($existing->trashed(), 409);

                return $existing;
            }
            $ids = $input['media_ids'] ?? [];
            $images = Media::whereKey($ids)->where('user_id', $user->id)->where('purpose', 'post')->where('status', 'ready')->lockForUpdate()->get();
            if (count($ids) !== $images->count()) {
                throw ValidationException::withMessages(['media_ids' => 'Select your own ready post images.']);
            }
            $post = Post::forceCreate($key + ['caption' => $input['caption'] ?? '', 'place' => $input['place'] ?? null, 'photo_ratio' => $input['photo_ratio'] ?? null, 'audience' => $input['audience'] ?? 'Everyone']);
            foreach ($ids as $position => $id) {
                $post->media()->attach($id, ['position' => $position, 'role' => 'image']);
            }
            $this->tags($post);

            return $post;
        });
    }

    public function tags(Post|Reel $post): void
    {
        $prefix = $post instanceof Post ? 'post' : 'reel';
        $this->mentions($post, $prefix);
        preg_match_all('/(?<![\p{L}\p{N}_])#([\p{L}\p{N}_]{1,80})(?![\p{L}\p{N}_])/u', mb_strtolower($post->caption), $matches);
        $names = array_unique($matches[1]);
        DB::table($prefix.'_hashtags')->where($prefix.'_id', $post->id)->delete();
        if (! $names) {
            return;
        }
        sort($names);
        DB::table('hashtags')->insertOrIgnore(array_map(fn ($name) => ['name' => $name], $names));
        $ids = DB::table('hashtags')->whereIn('name', $names)->pluck('id');
        DB::table($prefix.'_hashtags')->insert($ids->map(fn ($id) => ['hashtag_id' => $id, $prefix.'_id' => $post->id])->all());
    }

    private function mentions(Post|Reel $item, string $type): void
    {
        preg_match_all('/(?<![\p{L}\p{N}._@])@([a-z0-9_][a-z0-9._]{2,19})(?![a-z0-9._])/i', $item->caption, $matches);
        $names = array_unique(array_map('strtolower', $matches[1]));
        if (count($names) > 20) {
            throw ValidationException::withMessages(['caption' => 'Use up to 20 mentions.']);
        }
        $target = ['kind' => 'mention', 'target_type' => $type, 'target_id' => $item->id, 'actor_id' => $item->user_id];
        $previous = DB::table('notifications')->where($target);
        $allowed = [];
        if ($names) {
            $recipients = User::whereIn('username', $names)->where('id', '<>', $item->user_id)
                ->whereHas('settings', fn ($q) => $q->where('allow_mentions', true))->get();
            foreach ($recipients as $recipient) {
                if ($item->newQuery()->visibleTo($recipient)->whereKey($item)->exists()) {
                    $allowed[] = $recipient->id;
                }
            }
        }
        $existing = (clone $previous)->pluck('user_id')->all();
        $previous->whereNotIn('user_id', $allowed)->delete();
        foreach (array_diff($allowed, $existing) as $id) {
            Activity::record($target + ['user_id' => $id]);
        }
    }

    public function query(?User $viewer, bool $reels = false)
    {
        $prefix = $reels ? 'reel' : 'post';
        $model = $reels ? Reel::class : Post::class;
        $query = $model::visibleTo($viewer)->with(['author.profile.avatar', 'media'])->select($prefix.'s.*');
        if ($viewer) {
            $query->selectSub(DB::table('follows')->whereColumn('target_id', $prefix.'s.user_id')->where('user_id', $viewer->id)
                ->selectRaw("case when accepted_at is null then 'pending' else 'following' end")->limit(1), 'viewer_relationship');
            $query->selectSub(DB::table($prefix.'_interests')->whereColumn($prefix.'_id', $prefix.'s.id')->where('user_id', $viewer->id)->select('value')->limit(1), 'viewer_interest');
            $query->selectSub(DB::table('reports')->whereColumn('target_id', $prefix.'s.id')->where('target_type', $prefix)->where('user_id', $viewer->id)->selectRaw('true')->limit(1), 'viewer_reported');
        }
        if ($reels) {
            $query->selectSub(DB::table('reel_views')->whereColumn('reel_id', 'reels.id')->selectRaw('count(*)'), 'views');
        }
        foreach (['likes', 'bookmarks', 'reposts', 'shares', 'comments'] as $kind) {
            $rows = DB::table($prefix.'_'.$kind)->whereColumn($prefix.'_id', $prefix.'s.id');
            if ($kind === 'comments') {
                $rows->whereNull('deleted_at');
            }
            $query->selectSub((clone $rows)->selectRaw('count(*)'), $kind);
            if ($viewer && in_array($kind, ['likes', 'bookmarks', 'reposts'])) {
                $query->selectSub($rows->where('user_id', $viewer->id)->selectRaw('true')->limit(1), 'viewer_'.$kind);
            }
        }

        return $query;
    }
}
