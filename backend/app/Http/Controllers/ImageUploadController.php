<?php

namespace App\Http\Controllers;

use App\Http\Requests\ImageUploadRequest;
use App\Models\Media;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImageUploadController extends Controller
{
    public function __invoke(ImageUploadRequest $request)
    {
        $file = $request->file('file');
        $image = @imagecreatefromstring($file->getContent());
        abort_unless($image, 422, 'Cannot decode image.');
        $purpose = $request->validated('purpose');
        if ($purpose === 'chat') {
            $mime = $file->getMimeType();
            $ext = match ($mime) {
                'image/jpeg' => 'jpg',
                'image/png' => 'png',
                'image/webp' => 'webp',
                default => abort(422, 'Unsupported image type.'),
            };
            $bytes = $file->getContent();
            $key = 'chat/'.Str::uuid().'.'.$ext;
        } else {
            $mime = 'image/webp';
            $width = imagesx($image);
            $height = imagesy($image);
            $limit = $purpose === 'avatar' ? 768 : 2048;
            $scale = min(1, $limit / max($width, $height));
            $thumbnail = imagescale($image, max(1, (int) ($width * $scale)), max(1, (int) ($height * $scale)));
            abort_unless($thumbnail, 422, 'Cannot resize image.');
            imagealphablending($thumbnail, false);
            imagesavealpha($thumbnail, true);
            ob_start();
            try {
                $ok = imagewebp($thumbnail, null, 85);
                $bytes = ob_get_contents();
            } finally {
                ob_end_clean();
            }
            abort_unless($ok && $bytes, 422, 'Cannot encode image.');
            $key = $purpose.'/'.Str::uuid().'.webp';
        }
        $disk = Storage::disk('s3');
        abort_unless($disk->put($key, $bytes, ['visibility' => 'private', 'ContentType' => $mime]), 503, 'Upload unavailable.');
        try {
            $media = Media::forceCreate(['user_id' => $request->user()->id, 'purpose' => $purpose, 'object_key' => $key, 'mime' => $mime, 'bytes' => strlen($bytes), 'status' => 'ready']);
        } catch (\Throwable $error) {
            $disk->delete($key);
            throw $error;
        }

        return response()->json(['data' => ['id' => $media->id, 'status' => 'ready']], 201);
    }
}
