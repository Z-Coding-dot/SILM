<?php

namespace App\Http\Controllers;

use App\Http\Resources\PersonResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class ActivityController extends Controller
{
    private function inbox(Request $request)
    {
        return DB::table('notifications')->where('user_id', $request->user()->id)
            ->whereNotIn('kind', ['message', 'story_reply'])
            ->whereIn('actor_id', User::visibleTo($request->user())->select('id'));
    }

    public function index(Request $request)
    {
        $query = $this->inbox($request);
        $unread = (clone $query)->whereNull('read_at')->count();
        $page = $query->latest()->orderByDesc('id')->cursorPaginate(25);
        $actors = User::with('profile.avatar')->whereKey($page->pluck('actor_id')->all())->get()->keyBy('id');
        $edges = DB::table('follows')->where('user_id', $request->user()->id)->whereIn('target_id', $actors->keys())->get()->keyBy('target_id');
        $page->through(fn ($n) => ['id' => $n->id, 'user' => new PersonResource($actors->get($n->actor_id)), 'kind' => $n->kind,
            'relationship' => $edges->has($n->actor_id) ? ($edges[$n->actor_id]->accepted_at ? 'following' : 'pending') : 'none',
            'target_type' => $n->target_type, 'target_id' => $n->target_id, 'read' => $n->read_at !== null, 'created_at' => Carbon::parse($n->created_at)->toISOString()]);

        return response()->json($page->toArray() + ['unread' => $unread]);
    }

    public function read(Request $request, ?string $notification = null)
    {
        $query = $this->inbox($request);
        if ($notification) {
            $query->where('id', $notification);
            abort_unless($query->exists(), 404);
        }
        $query->whereNull('read_at')->update(['read_at' => now(), 'updated_at' => now()]);

        return response()->json(['data' => ['unread' => $this->inbox($request)->whereNull('read_at')->count()]]);
    }

    public function destroy(Request $request, string $notification)
    {
        abort_unless($this->inbox($request)->where('id', $notification)->delete(), 404);

        return response()->noContent();
    }
}
