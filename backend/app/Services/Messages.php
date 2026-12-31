<?php

namespace App\Services;

use App\Events\ThreadEvent;
use App\Models\Conversation;
use App\Models\Media;
use App\Models\Message;
use App\Models\Post;
use App\Models\Reel;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class Messages
{
    public function history(Conversation $thread, User $viewer)
    {
        $q = $thread->messages()->select('messages.*')->with(['user', 'attachments', 'original:id,conversation_id,user_id,body'])
            ->selectSub(DB::table('message_reads')->whereColumn('message_id', 'messages.id')->whereColumn('user_id', '<>', 'messages.user_id')->select('created_at')->limit(1), 'read_at')
            ->selectSub(DB::table('story_replies')->whereColumn('message_id', 'messages.id')->select('story_id')->limit(1), 'story_id');
        foreach (['post' => Post::class, 'reel' => Reel::class] as $kind => $model) {
            $q->selectSub($model::visibleTo($viewer)->whereColumn($kind.'s.id', 'messages.'.$kind.'_id')->select('id'), 'visible_'.$kind);
        }

        return $q;
    }

    public function send(Conversation $thread, User $actor, array $input): Message
    {
        return DB::transaction(function () use ($thread, $actor, $input) {
            $thread = Conversation::lockForUpdate()->findOrFail($thread->id);
            Gate::forUser($actor)->authorize('view', $thread);
            $peer = $thread->participants()->where('users.id', '<>', $actor->id)->firstOrFail();
            $key = ['user_id' => $actor->id, 'client_id' => $input['client_id']];
            $existing = Message::where($key)->first();
            if ($existing) {
                abort_unless($existing->conversation_id === $thread->id, 409);

                return $existing;
            }
            foreach (['post_id' => Post::class, 'reel_id' => Reel::class] as $field => $model) {
                if (isset($input[$field])) {
                    $model::visibleTo($actor)->where('user_id', $peer->id)->findOrFail($input[$field]);
                }
            }
            if (isset($input['reply_to_id'])) {
                $thread->messages()->sharedLock()->findOrFail($input['reply_to_id']);
            }
            $message = Message::forceCreate($key + ['reply_to_id' => $input['reply_to_id'] ?? null, 'conversation_id' => $thread->id, 'body' => $input['body'] ?? null, 'post_id' => $input['post_id'] ?? null, 'reel_id' => $input['reel_id'] ?? null]);
            if (isset($input['attachment_id'])) {
                $file = Media::where(['user_id' => $actor->id, 'purpose' => 'chat', 'status' => 'ready'])->lockForUpdate()->findOrFail($input['attachment_id']);
                $message->attachments()->attach($file);
            }
            $thread->touch();
            DB::table('conversation_participants')->where('conversation_id', $thread->id)->update(['archived_at' => null]);
            $payload = ['id' => $message->id, 'sender' => $actor->public_id];
            if (! isset($input['attachment_id']) && ! $message->reply_to_id && ! $message->post_id && ! $message->reel_id && strlen($message->body ?? '') <= 2000) {
                $payload += ['text' => $message->body, 'created_at' => $message->created_at->toISOString()];
            }
            event(new ThreadEvent($thread->id, 'message.created', $payload));
            Activity::record(['user_id' => $peer->id, 'actor_id' => $actor->id, 'kind' => 'message', 'target_type' => 'conversation', 'target_id' => $thread->id]);

            return $message;
        }, 3);
    }

    public function read(Conversation $thread, User $viewer, string $id): void
    {
        $last = $thread->messages()->findOrFail($id);
        $rows = DB::select('INSERT INTO message_reads (message_id,user_id)
            SELECT id,? FROM messages WHERE conversation_id=? AND user_id<>? AND (created_at,id) <= (SELECT created_at,id FROM messages WHERE id=?)
            ON CONFLICT DO NOTHING RETURNING message_id', [$viewer->id, $thread->id, $viewer->id, $last->id]);
        if ($rows) {
            event(new ThreadEvent($thread->id, 'message.read', ['id' => $last->id, 'reader' => $viewer->public_id]));
        }
    }
}
