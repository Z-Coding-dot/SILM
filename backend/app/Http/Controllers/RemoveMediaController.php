<?php

namespace App\Http\Controllers;

use App\Jobs\RemoveMedia;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class RemoveMediaController extends Controller
{
    public function __invoke(Request $request, string $media)
    {
        DB::transaction(function () use ($request, $media) {
            $item = Media::where('user_id', $request->user()->id)->lockForUpdate()->findOrFail($media);
            abort_if($item->status === 'pending', 409, 'Processing in progress.');
            foreach (['post_media', 'reel_media', 'story_media', 'message_attachments'] as $table) {
                abort_if(DB::table($table)->where('media_id', $item->id)->exists(), 409, 'This file is still attached.');
            }
            abort_if(DB::table('user_profiles')->where('avatar_id', $item->id)->exists(), 409, 'Remove the profile picture first.');
            $item->forceFill(['status' => 'deleting'])->save();
            RemoveMedia::dispatch($item->id)->afterCommit();
        });

        return response()->json(['data' => ['status' => 'deleting']], 202);
    }
}
