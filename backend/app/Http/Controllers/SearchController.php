<?php

namespace App\Http\Controllers;

use App\Http\Resources\PersonResource;
use App\Http\Resources\PostResource;
use App\Http\Resources\ReelResource;
use App\Models\Hashtag;
use App\Models\User;
use App\Services\Posts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class SearchController extends Controller
{
    private const TOPICS = [
        'Everyday life' => ['morning', 'home', 'day', 'evening'],
        'Food & recipes' => ['food', 'recipe', 'table', 'tea', 'family'],
        'Art & craft' => ['art', 'craft', 'made', 'design'],
        'Places to visit' => ['road', 'hill', 'mountain', 'valley', 'place', 'balkh', 'kabul'],
        'Community' => ['family', 'community', 'gathering', 'people', 'together'],
        'Family' => ['family', 'home', 'table', 'together'],
    ];

    public function __invoke(Request $request, Posts $posts)
    {
        $data = $request->validate(['q' => 'nullable|string|max:100', 'topic' => ['nullable', Rule::in(array_keys(self::TOPICS))],
            'users_cursor' => 'nullable|string|max:512', 'posts_cursor' => 'nullable|string|max:512', 'reels_cursor' => 'nullable|string|max:512', 'tags_cursor' => 'nullable|string|max:512']);
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);
        $term = ltrim($data['q'] ?? '', '@#');
        $pattern = '%'.addcslashes($term, '%_\\').'%';
        $people = User::visibleTo($viewer)->with('profile.avatar');
        if ($viewer) {
            $people->select('users.*')->where('users.id', '<>', $viewer->id)
                ->selectSub(DB::table('follows')->whereColumn('target_id', 'users.id')->where('user_id', $viewer->id)
                    ->selectRaw("case when accepted_at is null then 'pending' else 'following' end")->limit(1), 'viewer_relationship');
        }
        if ($term !== '') {
            $people->where(fn ($q) => $q->where('name', 'ilike', $pattern)->orWhere('username', 'ilike', $pattern)
                ->orWhere(fn ($q) => $q->whereHas('settings', fn ($s) => $s->where('private_account', false))
                    ->whereHas('profile', fn ($p) => $p->where('location', 'ilike', $pattern))));
        } elseif ($viewer) {
            $people->whereNotIn('id', DB::table('follows')->where('user_id', $viewer->id)->select('target_id'));
        }
        $groups = ['users' => $this->page($people->orderBy('public_id'), 'users', PersonResource::class)];
        $tags = Hashtag::where('name', 'ilike', $pattern);
        $pivots = [];
        foreach (['post', 'reel'] as $kind) {
            $reels = $kind === 'reel';
            $query = $posts->query($viewer, $reels);
            if ($reels) {
                $query->with('hashtags')->whereHas('media', fn ($m) => $m->where('purpose', 'reel')->where('status', 'ready')->whereBetween('duration_ms', [1, 100000]));
            }
            if ($viewer) {
                $query->whereNotIn('id', DB::table($kind.'_interests')->where(['user_id' => $viewer->id, 'value' => 'less'])->select($kind.'_id'));
            }
            if (isset($data['topic'])) {
                $terms = self::TOPICS[$data['topic']];
                $query->where(function ($q) use ($terms, $reels) {
                    foreach ($terms as $word) {
                        $q->orWhere('caption', 'ilike', "%$word%")->orWhere('place', 'ilike', "%$word%");
                        if ($reels) {
                            $q->orWhereHas('author', fn ($a) => $a->where('name', 'ilike', "%$word%")->orWhere('username', 'ilike', "%$word%"));
                        }
                    }
                });
            }
            if ($term !== '') {
                $query->where(fn ($q) => $q->whereRaw("to_tsvector('simple',caption) @@ plainto_tsquery('simple',?)", [$term])
                    ->orWhere('caption', 'ilike', $pattern)->orWhere('place', 'ilike', $pattern)
                    ->orWhereHas('author', fn ($a) => $a->where('name', 'ilike', $pattern)->orWhere('username', 'ilike', $pattern)));
            }
            $pivots[] = DB::table($kind.'_hashtags')->whereIn($kind.'_id', (clone $query)->select('id'))->select('hashtag_id');
            $groups[$kind.'s'] = $this->page($query->latest()->orderByDesc('id'), $kind.'s', $reels ? ReelResource::class : PostResource::class);
        }
        $tags->where(fn ($q) => $q->whereIn('id', $pivots[0])->orWhereIn('id', $pivots[1]));
        $groups['hashtags'] = $this->page($tags->select('id', 'name')->orderBy('name'), 'tags');

        return response()->json(['data' => $groups]);
    }

    private function page($query, string $group, ?string $resource = null): array
    {
        $page = $query->cursorPaginate(15, ['*'], $group.'_cursor');

        return ['items' => $resource ? $resource::collection($page->getCollection()) : $page->items(), 'next_cursor' => $page->nextCursor()?->encode()];
    }
}
