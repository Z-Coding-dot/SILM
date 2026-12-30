<?php

namespace App\Http\Controllers;

use App\Http\Resources\StoryResource;
use App\Models\Media;
use App\Models\Story;
use App\Models\User;
use App\Services\Activity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class StoryController extends Controller
{
    private function query(Request $request)
    {
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);
        $q = Story::visibleTo($viewer)->with(['author.profile.avatar', 'media'])->select('stories.*');
        foreach (['story_likes' => 'liked', 'story_views' => 'viewed'] as $table => $key) {
            $q->selectSub(DB::table($table)->whereColumn('story_id', 'stories.id')->where('user_id', $viewer?->id)->selectRaw('true')->limit(1), $key);
        }

        return $q;
    }

    public function index(Request $request, ?User $person = null)
    {
        $q = $this->query($request);
        $viewer = $request->user('sanctum');
        if ($person) {
            abort_unless(User::visibleTo($viewer)->whereKey($person)->exists(), 404);
            $q->where('user_id', $person->id);
        } elseif ($viewer) {
            $q->where(fn ($q) => $q->where('user_id', $viewer->id)->orWhereIn('user_id', DB::table('follows')->where('user_id', $viewer->id)->whereNotNull('accepted_at')->select('target_id')));
        }

        return StoryResource::collection($q->orderBy('created_at', $person ? 'asc' : 'desc')->orderBy('id')->cursorPaginate(30));
    }

    public function show(Request $request, string $story): StoryResource
    {
        return new StoryResource($this->query($request)->findOrFail($story));
    }

    public function store(Request $request)
    {
        $input = $request->validate(['client_id' => 'required|uuid', 'media_id' => 'required_without:caption|nullable|uuid', 'caption' => 'required_without:media_id|nullable|string|max:160', 'place' => 'nullable|string|max:255', 'audience' => 'sometimes|in:Everyone,Followers']);
        $story = DB::transaction(function () use ($request, $input) {
            $owner = User::lockForUpdate()->findOrFail($request->user()->id);
            $key = ['user_id' => $owner->id, 'client_id' => $input['client_id']];
            $existing = Story::withTrashed()->where($key)->first();
            if ($existing) {
                return $existing;
            }
            $image = null;
            if (isset($input['media_id'])) {
                $image = Media::where(['user_id' => $owner->id, 'status' => 'ready'])->whereIn('purpose', ['story', 'story_video'])->lockForUpdate()->find($input['media_id']);
                abort_unless($image, 422, 'Select your own ready story photo or video.');
            }
            $story = Story::forceCreate($key + ['caption' => $input['caption'] ?? '', 'place' => $input['place'] ?? null, 'audience' => $input['audience'] ?? 'Everyone']);
            if ($image) {
                $story->media()->attach($image, ['role' => $image->purpose === 'story' ? 'image' : 'video']);
            }

            return $story;
        });

        return $this->show($request, $story->id)->response()->setStatusCode($story->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Story $story)
    {
        Gate::authorize('delete', $story);
        $story->delete();

        return response()->noContent();
    }

    public function interact(Request $request, string $story)
    {
        $viewer = $request->user();
        DB::transaction(function () use ($request, $story, $viewer) {
            $item = Story::visibleTo($viewer)->lockForUpdate()->findOrFail($story);
            $pair = ['story_id' => $item->id, 'user_id' => $viewer->id];
            if ($request->routeIs('story.view')) {
                DB::table('story_views')->insertOrIgnore($pair);

                return;
            }
            $event = ['actor_id' => $viewer->id, 'user_id' => $item->user_id, 'target_type' => 'story', 'target_id' => $item->id, 'kind' => 'story_like'];
            if ($request->isMethod('delete')) {
                DB::table('story_likes')->where($pair)->delete();
                DB::table('notifications')->where($event)->delete();
            } elseif (DB::table('story_likes')->insertOrIgnore($pair) && $viewer->id !== $item->user_id) {
                Activity::record($event);
            }
        });

        return $this->show($request, $story);
    }
}
