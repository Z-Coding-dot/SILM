<?php

namespace App\Http\Controllers;

use App\Events\ThreadEvent;
use App\Models\Story;
use App\Services\Activity;
use App\Services\DirectThreads;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class StoryReplyController extends Controller
{
    public function __invoke(Request $request, string $story, DirectThreads $threads)
    {
        $input = $request->validate(['body' => 'required|string|max:1000', 'client_id' => 'required|uuid']);
        $actor = $request->user();

        return DB::transaction(function () use ($threads, $input, $actor, $story) {
            $item = Story::visibleTo($actor)->findOrFail($story);
            $thread = $threads->resolve($actor, $item->author);
            $item = Story::visibleTo($actor)->lockForUpdate()->findOrFail($story);
            $key = ['user_id' => $actor->id, 'client_id' => $input['client_id']];
            $existing = DB::table('messages')->where($key)->first();
            if ($existing) {
                abort_unless($existing->conversation_id === $thread->id && DB::table('story_replies')->where(['message_id' => $existing->id, 'story_id' => $item->id])->exists(), 409);
                $message = $existing->id;
            } else {
                $message = DB::table('messages')->insertGetId($key + ['body' => $input['body'], 'conversation_id' => $thread->id]);
                $thread->touch();
                DB::table('conversation_participants')->where('conversation_id', $thread->id)->update(['archived_at' => null]);
                event(new ThreadEvent($thread->id, 'message.created', ['id' => $message, 'sender' => $actor->public_id]));
                DB::table('story_replies')->insert(['message_id' => $message, 'story_id' => $item->id]);
                Activity::record(['user_id' => $item->user_id, 'actor_id' => $actor->id, 'kind' => 'story_reply', 'target_type' => 'conversation', 'target_id' => $thread->id]);
            }

            return response()->json(['data' => ['id' => $message, 'conversation_id' => $thread->id]], $existing ? 200 : 201);
        }, 3);
    }
}
