<?php

namespace App\Http\Controllers;

use App\Http\Resources\PersonResource;
use App\Models\Conversation;
use App\Models\User;
use App\Services\DirectThreads;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ConversationController extends Controller
{
    private function inbox(User $actor)
    {
        return Conversation::whereHas('participants', fn ($q) => $q->whereKey($actor)->whereNull('conversation_participants.archived_at'))
            ->whereHas('participants', fn ($q) => $q->where('users.id', '<>', $actor->id)->visibleTo($actor));
    }

    private function unreadRows(User $actor)
    {
        return DB::table('messages')->where('messages.user_id', '<>', $actor->id)
            ->whereNotExists(fn ($q) => $q->from('message_reads')->whereColumn('message_id', 'messages.id')->where('user_id', $actor->id));
    }

    public function unread(Request $request)
    {
        $user = $request->user();

        return response()->json(['data' => ['unread' => $this->unreadRows($user)->whereIn('conversation_id', $this->inbox($user)->select('id'))->count()]]);
    }

    public function index(Request $request)
    {
        $actor = $request->user();
        $term = $request->validate(['q' => 'nullable|string|max:100'])['q'] ?? '';
        $query = $this->inbox($actor)->select('conversations.*')
            ->with(['participants' => fn ($q) => $q->where('users.id', '<>', $actor->id)->with('profile.avatar')])
            ->selectSub($this->unreadRows($actor)->whereColumn('conversation_id', 'conversations.id')->selectRaw('count(*)'), 'unread')
            ->selectSub(DB::table('messages')->whereColumn('conversation_id', 'conversations.id')->latest()->orderByDesc('id')->select('body')->limit(1), 'last_body');
        if ($term !== '') {
            $pattern = '%'.addcslashes(ltrim($term, '@'), '%_\\').'%';
            $query->whereHas('participants', fn ($q) => $q->where('users.id', '<>', $actor->id)->where(fn ($q) => $q->where('name', 'ilike', $pattern)->orWhere('username', 'ilike', $pattern)));
        }

        return $query->orderByDesc('updated_at')->orderByDesc('id')->cursorPaginate(25)->withQueryString()
            ->through(fn ($thread) => ['id' => $thread->id, 'peer' => new PersonResource($thread->participants->first()), 'last_body' => $thread->last_body, 'unread' => $thread->unread, 'updated_at' => $thread->updated_at]);
    }

    public function store(Request $request, DirectThreads $threads)
    {
        $id = $request->validate(['peer_id' => 'required|uuid'])['peer_id'];
        $peer = User::where('public_id', $id)->firstOrFail();
        $thread = $threads->resolve($request->user(), $peer);
        DB::table('conversation_participants')->where(['user_id' => $request->user()->id, 'conversation_id' => $thread->id])->update(['archived_at' => null]);

        return response()->json(['data' => ['id' => $thread->id]]);
    }

    public function archive(Request $request, Conversation $thread)
    {
        DB::table('conversation_participants')->where(['user_id' => $request->user()->id, 'conversation_id' => $thread->id])->update(['archived_at' => now()]);

        return response()->noContent();
    }
}
