<?php

namespace App\Http\Controllers;

use App\Http\Resources\ReelResource;
use App\Models\Media;
use App\Models\Reel;
use App\Models\User;
use App\Services\Activity;
use App\Services\Posts;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ReelController extends Controller
{
    public function __construct(private Posts $posts) {}

    private function query(Request $request)
    {
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);

        return $this->posts->query($viewer, true)->with('hashtags')->whereHas('media', fn ($m) => $m->where('purpose', 'reel')->where('status', 'ready')->whereBetween('duration_ms', [1, 100000]));
    }

    public function index(Request $request, ?User $person = null)
    {
        $q = $this->query($request);
        $viewer = $request->user('sanctum');
        if ($person) {
            abort_unless(User::visibleTo($viewer)->whereKey($person)->exists(), 404);
            $q->where('user_id', $person->id);
        } elseif ($request->routeIs('mine.reels')) {
            $q->where('user_id', $viewer->id);
        } elseif ($request->routeIs('saved.reels', 'reposted.reels')) {
            $table = $request->routeIs('saved.reels') ? 'reel_bookmarks' : 'reel_reposts';
            $q->whereIn('id', DB::table($table)->select('reel_id')->where('user_id', $viewer->id));
        } elseif ($viewer) {
            $q->whereNotIn('id', DB::table('reel_interests')->select('reel_id')->where(['user_id' => $viewer->id, 'value' => 'less']));
        }

        return ReelResource::collection($q->latest()->orderByDesc('id')->cursorPaginate(12));
    }

    public function show(Request $request, string $reel): ReelResource
    {
        return new ReelResource($this->query($request)->findOrFail($reel));
    }

    public function store(Request $request)
    {
        $input = $request->validate(['client_id' => 'required|uuid', 'video_id' => 'required|uuid', 'cover_id' => 'nullable|uuid', 'caption' => 'nullable|string|max:500', 'place' => 'nullable|string|max:255', 'audio_title' => 'nullable|string|max:255', 'audience' => 'sometimes|in:Everyone,Followers']);
        $reel = DB::transaction(function () use ($request, $input) {
            $owner = User::lockForUpdate()->findOrFail($request->user()->id);
            $key = ['user_id' => $owner->id, 'client_id' => $input['client_id']];
            $existing = Reel::withTrashed()->where($key)->first();
            if ($existing) {
                return $existing;
            }
            $files = Media::where(['user_id' => $owner->id, 'status' => 'ready'])->lockForUpdate();
            $video = (clone $files)->where('purpose', 'reel')->whereBetween('duration_ms', [1, 100000])->find($input['video_id']);
            abort_unless($video, 422, 'Choose a ready Reel video up to 100 seconds long.');
            $reel = Reel::forceCreate($key + ['caption' => $input['caption'] ?? '', 'place' => $input['place'] ?? null, 'audio_title' => $input['audio_title'] ?? null, 'audience' => $input['audience'] ?? 'Everyone']);
            $reel->media()->attach($video, ['role' => 'video']);
            if (isset($input['cover_id'])) {
                $cover = $files->where('purpose', 'cover')->find($input['cover_id']);
                abort_unless($cover, 422, 'Choose your own cover.');
                $reel->media()->attach($cover, ['role' => 'cover']);
            }
            $this->posts->tags($reel);
            Activity::published($owner->id, 'reel', $reel->id);

            return $reel;
        });

        return $this->show($request, $reel->id)->response()->setStatusCode($reel->wasRecentlyCreated ? 201 : 200);
    }

    public function update(Request $request, Reel $reel): ReelResource
    {
        Gate::authorize('update', $reel);
        $fields = $request->validate(['caption' => 'sometimes|nullable|string|max:500', 'place' => 'sometimes|nullable|string|max:255', 'audio_title' => 'sometimes|nullable|string|max:255', 'audience' => 'sometimes|in:Everyone,Followers']);
        DB::transaction(function () use ($reel, $fields) {
            $reel->forceFill($fields);
            $reel->caption ??= '';
            $reel->save();
            $this->posts->tags($reel);
        });

        return $this->show($request, $reel->id);
    }

    public function destroy(Reel $reel)
    {
        Gate::authorize('delete', $reel);
        DB::transaction(function () use ($reel) {
            $reel->delete();
            DB::table('notifications')->where('target_type', 'reel')->where('target_id', $reel->id)->delete();
        });

        return response()->noContent();
    }

    public function view(Request $request, string $reel)
    {
        $item = $this->query($request)->findOrFail($reel);
        $ms = $request->validate(['watched_ms' => 'required|integer|min:1|max:100000'])['watched_ms'];
        $ms = min($ms, $item->media->firstWhere('pivot.role', 'video')->duration_ms);
        DB::statement('INSERT INTO reel_views (reel_id,user_id,watched_ms) VALUES (?,?,?) ON CONFLICT (user_id,reel_id) DO UPDATE SET watched_ms=greatest(reel_views.watched_ms,excluded.watched_ms),updated_at=now()', [$reel, $request->user()->id, $ms]);

        return response()->json(['data' => ['views' => DB::table('reel_views')->where('reel_id', $reel)->count()]]);
    }
}
