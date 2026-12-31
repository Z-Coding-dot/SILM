<?php

namespace App\Http\Controllers;

use App\Jobs\ProcessVideo;
use App\Models\Media;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Storage;

class VideoController extends Controller
{
    // A single private staging file per account bounds unfinished uploads.
    public function part(Request $request)
    {
        $input = $request->validate([
            'upload' => 'required|uuid',
            'offset' => 'required|integer|min:0|max:536870911',
            'size' => 'required|integer|min:1|max:536870912',
            'chunk' => 'required|string|max:983040',
        ]);
        $bytes = base64_decode($input['chunk'], true);
        $offset = (int) $input['offset'];
        $size = (int) $input['size'];
        abort_unless($bytes !== false && strlen($bytes) === min(737280, $size - $offset), 422);
        $user = $request->user()->id;
        if ($offset === 0) {
            abort_unless(RateLimiter::attempt('reel-start:'.$user, 5, fn () => true), 429);
        }
        $directory = storage_path('app/private/reel-parts');
        File::ensureDirectoryExists($directory);
        $path = $directory.'/'.$user.'.part';
        $handle = fopen($path.'.id', 'c+b');
        try {
            abort_unless(flock($handle, LOCK_EX), 503);
            $identity = $input['upload'].':'.$size;
            if ($offset === 0) {
                abort_unless(ftruncate($handle, 0) && fwrite($handle, $identity) && fflush($handle), 503);
                File::delete($path);
            } else {
                clearstatcache(true, $path);
                abort_unless(stream_get_contents($handle) === $identity && is_file($path)
                    && filesize($path) === $offset, 409, 'Upload changed. Please retry.');
            }
            abort_unless(file_put_contents($path, $bytes, FILE_APPEND) === strlen($bytes), 503);
            $next = $offset + strlen($bytes);
            if ($next < $size) {
                return response()->json(['data' => ['offset' => $next]]);
            }
            try {
                clearstatcache(true, $path);
                $file = new UploadedFile($path, 'reel.mp4', null, null, true);
                $assembled = Request::create('/', 'POST', ['purpose' => 'reel'], [], ['file' => $file]);
                $assembled->setUserResolver($request->getUserResolver());

                return $this->store($assembled);
            } finally {
                ftruncate($handle, 0);
                File::delete($path);
            }
        } finally {
            fclose($handle);
        }
    }

    public function store(Request $request)
    {
        if ($request->file('file') instanceof UploadedFile && in_array($request->file('file')->getError(), [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)) {
            abort(413, 'Upload exceeds the server request limit.');
        }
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
