<?php

namespace App\Http\Controllers;

use App\Http\Resources\CommentResource;
use App\Models\Post;
use App\Models\PostComment;
use App\Models\User;
use App\Services\Activity;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PostCommentController extends Controller
{
    protected string $kind = 'post';

    protected string $model = Post::class;

    protected string $comments = PostComment::class;

    protected string $likesTable = 'comment_likes';

    private function query(?User $viewer)
    {
        $likes = DB::table($this->likesTable)->whereColumn('comment_id', $this->kind.'_comments.id');

        return $this->comments::whereIn($this->kind.'_id', $this->model::visibleTo($viewer)->select('id'))
            ->whereIn('user_id', User::visibleTo($viewer)->select('id'))->with('author.profile.avatar')
            ->select($this->kind.'_comments.*')->selectSub((clone $likes)->selectRaw('count(*)'), 'likes')
            ->selectSub($likes->where('user_id', $viewer?->id)->selectRaw('true')->limit(1), 'liked');
    }

    public function index(Request $request, string $post)
    {
        $viewer = $request->user('sanctum');
        abort_if($request->bearerToken() && ! $viewer, 401);
        $this->model::visibleTo($viewer)->findOrFail($post);

        return CommentResource::collection($this->query($viewer)->where($this->kind.'_id', $post)->latest()->orderByDesc('id')->cursorPaginate(25));
    }

    public function store(Request $request, string $post)
    {
        $actor = $request->user();
        $input = $request->validate(['body' => 'required|string|max:300', 'parent_id' => 'nullable|uuid', 'client_id' => 'required|uuid']);
        $row = DB::transaction(function () use ($actor, $input, $post) {
            $item = $this->model::visibleTo($actor)->lockForUpdate()->findOrFail($post);
            $parent = isset($input['parent_id']) ? $this->query($actor)->where($this->kind.'_id', $post)->findOrFail($input['parent_id']) : null;
            $data = $input + ['user_id' => $actor->id, $this->kind.'_id' => $post];
            $added = DB::table($this->kind.'_comments')->insertOrIgnore($data);
            $comment = $this->comments::where('user_id', $actor->id)->where('client_id', $input['client_id'])->first();
            abort_unless($comment && $comment->{$this->kind.'_id'} === $item->id, 409);
            $recipient = $parent?->user_id ?? $item->user_id;
            if ($added && $actor->id !== $recipient) {
                Activity::record(['user_id' => $recipient, 'actor_id' => $actor->id, 'kind' => $parent ? 'reply' : 'comment', 'target_type' => $this->kind, 'target_id' => $item->id]);
            }
            if ($added && $item->user_id !== $recipient && $actor->id !== $item->user_id) {
                Activity::record(['user_id' => $item->user_id, 'actor_id' => $actor->id, 'kind' => 'comment', 'target_type' => $this->kind, 'target_id' => $item->id]);
            }

            return $comment;
        });

        return new CommentResource($this->query($actor)->findOrFail($row->id));
    }

    public function update(Request $request, string $comment)
    {
        $row = $this->query($request->user())->findOrFail($comment);
        abort_unless($row->user_id === $request->user()->id, 403);
        $row->body = $request->validate(['body' => 'required|string|max:300'])['body'];
        $row->save();

        return new CommentResource($row);
    }

    public function destroy(Request $request, string $comment)
    {
        $row = $this->query($request->user())->findOrFail($comment);
        abort_unless($row->user_id === $request->user()->id, 403);
        $row->delete();

        return response()->noContent();
    }

    public function like(Request $request, string $comment)
    {
        $row = $this->query($request->user())->findOrFail($comment);
        $edge = ['user_id' => $request->user()->id, 'comment_id' => $row->id];
        if ($request->isMethod('delete')) {
            DB::table($this->likesTable)->where($edge)->delete();
        } else {
            DB::table($this->likesTable)->insertOrIgnore($edge);
        }

        return new CommentResource($this->query($request->user())->findOrFail($comment));
    }
}
