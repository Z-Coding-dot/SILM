<?php

namespace App\Http\Controllers;

use App\Http\Resources\PersonResource;
use App\Models\Post;
use App\Models\User;
use App\Services\Relationships;
use Illuminate\Http\Request;

class PeopleController extends Controller
{
    public function show(Request $request, User $person)
    {
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);
        $person = User::visibleTo($viewer)->with(['settings', 'profile.avatar'])->findOrFail($person->id);
        $relationship = $viewer?->outgoing()->whereKey($person->id)->first();
        $state = $relationship ? ($relationship->pivot->accepted_at ? 'following' : 'pending') : 'none';
        $private = $person->settings?->private_account ?? true;
        $canView = ! $private || $person->is($viewer) || $state === 'following';

        return (new PersonResource($person))->additional(['meta' => [
            'private' => $private, 'relationship' => $state, 'can_view' => $canView,
            'bio' => $canView ? $person->profile?->bio : null, 'location' => $canView ? $person->profile?->location : null,
            'followers' => $person->followers()->visibleTo($viewer)->count(),
            'following' => $person->following()->visibleTo($viewer)->count(),
            'posts' => Post::visibleTo($viewer)->where('user_id', $person->id)->count(),
        ]]);
    }

    public function connections(Request $request, User $person)
    {
        $viewer = $request->user();
        abort_unless(User::visibleTo($viewer)->whereKey($person)->exists(), 404);
        abort_unless($person->is($viewer) || $person->settings?->private_account === false || $person->followers()->whereKey($viewer)->exists(), 403);
        $query = $request->routeIs('people.following') ? $person->following() : $person->followers();

        return $this->page($query->visibleTo($viewer));
    }

    public function requests(Request $request)
    {
        return $this->page($request->user()->incoming()->wherePivotNull('accepted_at')->visibleTo($request->user()));
    }

    public function blocks(Request $request)
    {
        return $this->page($request->user()->blocked());
    }

    private function page($query)
    {
        return PersonResource::collection($query->with('profile.avatar')->orderBy('users.public_id')->cursorPaginate(25));
    }

    public function change(Request $request, User $person, Relationships $relationships)
    {
        $state = $relationships->change($request->user(), $person, $request->route()->getName());

        return response()->json(['data' => ['state' => $state]]);
    }
}
