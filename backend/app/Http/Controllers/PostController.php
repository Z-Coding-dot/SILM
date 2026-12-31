<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePostRequest;
use App\Http\Resources\PostResource;
use App\Models\Post;
use App\Models\User;
use App\Services\Activity;
use App\Services\Posts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class PostController extends Controller
{
    public function __construct(private Posts $posts) {}

    public function index(Request $request, ?User $person = null)
    {
        $request->validate(['filter' => 'sometimes|in:following,for-you', 'cursor' => 'sometimes|string|max:512']);
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);
        $query = $this->posts->query($viewer);
        if ($person) {
            abort_unless(User::visibleTo($viewer)->whereKey($person)->exists(), 404);
            $query->where('user_id', $person->id);
        } elseif ($request->routeIs('posts.mine')) {
            $query->where('user_id', $viewer->id);
        } elseif ($request->routeIs('posts.bookmarks', 'posts.reposts')) {
            $table = $request->routeIs('posts.bookmarks') ? 'post_bookmarks' : 'post_reposts';
            $query->whereIn('id', DB::table($table)->select('post_id')->where('user_id', $viewer->id));
        } else {
            if ($request->input('filter') === 'following') {
                abort_unless($viewer, 401);
                $query->whereIn('user_id', DB::table('follows')->select('target_id')->where('user_id', $viewer->id)->whereNotNull('accepted_at'));
            }
            if ($viewer) {
                $query->whereNotIn('id', DB::table('post_interests')->select('post_id')->where('user_id', $viewer->id)->where('value', 'less'));
            }
        }

        return PostResource::collection($query->latest()->orderByDesc('id')->cursorPaginate(20)->withQueryString());
    }

    public function view(Request $request, string $post)
    {
        $viewer = $request->user();
        $row = Post::visibleTo($viewer)->findOrFail($post);
        if ($row->user_id !== $viewer->id) {
            DB::table('post_views')->insertOrIgnore(['post_id' => $post, 'user_id' => $viewer->id]);
        }

        return response()->json(['data' => ['views' => DB::table('post_views')->where('post_id', $post)->count()]]);
    }

    public function show(Request $request, string $post): PostResource
    {
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);

        return new PostResource($this->posts->query($viewer)->findOrFail($post));
    }

    public function store(StorePostRequest $request)
    {
        $post = DB::transaction(function () use ($request) {
            $post = $this->posts->create($request->user(), $request->validated());
            if ($post->wasRecentlyCreated) {
                Activity::published($post->user_id, 'post', $post->id);
            }

            return $post;
        });

        return $this->show($request, $post->id)->response()->setStatusCode($post->wasRecentlyCreated ? 201 : 200);
    }

    public function update(Request $request, Post $post): PostResource
    {
        Gate::authorize('update', $post);
        $data = $request->validate(['caption' => ['present', 'nullable', 'string', 'max:5000']]);
        abort_if(blank($data['caption']) && ! $post->media()->exists(), 422, 'A text post needs a caption.');
        DB::transaction(function () use ($post, $data) {
            $post->caption = $data['caption'] ?? '';
            $post->save();
            $this->posts->tags($post);
        }, 3);

        return $this->show($request, $post->id);
    }

    public function destroy(Post $post)
    {
        Gate::authorize('delete', $post);
        DB::transaction(function () use ($post) {
            $post->delete();
            DB::table('notifications')->where('target_type', 'post')->where('target_id', $post->id)->delete();
        });

        return response()->noContent();
    }
}
