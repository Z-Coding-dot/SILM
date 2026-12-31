<?php

namespace App\Http\Controllers;

use App\Events\ThreadEvent;
use App\Http\Requests\SendMessageRequest;
use App\Http\Resources\MessageResource;
use App\Models\Conversation;
use App\Services\Messages;
use Illuminate\Http\Request;

class MessageController extends Controller
{
    public function __construct(private Messages $messages) {}

    public function index(Request $request, Conversation $thread)
    {
        $query = $this->messages->history($thread, $request->user());

        return MessageResource::collection($query->latest()->orderByDesc('id')->cursorPaginate(40));
    }

    public function show(Request $request, Conversation $thread, string $message)
    {
        return new MessageResource($this->messages->history($thread, $request->user())->findOrFail($message));
    }

    public function store(SendMessageRequest $request, Conversation $thread)
    {
        $row = $this->messages->send($thread, $request->user(), $request->validated());

        return $this->show($request, $thread, $row->id)->response()->setStatusCode($row->wasRecentlyCreated ? 201 : 200);
    }

    public function destroy(Request $request, Conversation $thread, string $message)
    {
        $row = $thread->messages()->where('user_id', $request->user()->id)->findOrFail($message);
        $row->delete();
        event(new ThreadEvent($thread->id, 'message.deleted', ['id' => $message]));

        return response()->noContent();
    }

    public function read(Request $request, Conversation $thread)
    {
        $id = $request->validate(['message_id' => 'required|uuid'])['message_id'];
        $this->messages->read($thread, $request->user(), $id);

        return response()->noContent();
    }

    public function typing(Request $request, Conversation $thread)
    {
        $data = $request->validate(['typing' => 'required|boolean']);
        event(new ThreadEvent($thread->id, 'typing', ['sender' => $request->user()->public_id, 'typing' => (bool) $data['typing'], 'expires_at' => now()->addSeconds(5)]));

        return response()->noContent();
    }
}
