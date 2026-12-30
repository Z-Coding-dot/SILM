<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessVideo;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class VideoController extends Controller
{
    public function store(Request $request)
    {
        $maxKb = $request->input('purpose') === 'reel' ? 524288 : 153600;
        $data = $request->validate(['file' => 'required|file|max:'.$maxKb.'|extensions:mp4,mov,m4v|mimetypes:video/mp4,video/quicktime,video/x-m4v', 'purpose' => 'required|in:reel,story_video']);
        $key = $data['file']->store('incoming', ['disk' => 's3', 'visibility' => 'private']);
        abort_unless($key, 503, 'Upload unavailable.');
        try {
            $media = Media::forceCreate(['user_id' => $request->user()->id, 'purpose' => $data['purpose'], 'object_key' => $key, 'status' => 'pending', 'bytes' => $data['file']->getSize(), 'mime' => $data['file']->getMimeType()]);
            ProcessVideo::dispatch($media->id)->onQueue('video');
        } catch (\Throwable $error) {
            Storage::disk('s3')->delete($key);
            if (isset($media)) {
                $media->delete();
            }
            throw $error;
        }

        return response()->json(['data' => ['id' => $media->id, 'status' => 'pending']], 202);
    }

    public function show(Request $request, string $media)
    {
        $item = Media::where('user_id', $request->user()->id)->findOrFail($media);
        $ready = $item->status === 'ready';
        $thumbnail = $item->variants['thumbnail'] ?? null;

        return response()->json(['data' => ['id' => $item->id, 'status' => $item->status, 'duration_ms' => $item->duration_ms, 'reason' => $item->variants['reason'] ?? null,
            'url' => $ready ? Storage::disk('s3')->temporaryUrl($item->object_key, now()->addMinutes(5)) : null,
            'thumbnail' => $ready && $thumbnail ? Storage::disk('s3')->temporaryUrl($thumbnail, now()->addMinutes(5)) : null]]);
    }
}
