<?php

// Run from backend with the isolated database and local test servers described in docs/deployment.md.
use App\Models\Media;
use App\Models\Message;
use App\Models\PostComment;
use App\Models\Reel;
use App\Models\Story;
use App\Models\User;
use App\Services\DirectThreads;
use App\Services\Posts;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Symfony\Component\Process\Exception\ProcessTimedOutException;
use Symfony\Component\Process\Process;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || DB::connection()->getDatabaseName() !== 'silm_test' || ! preg_match('/^qa(?:_[0-9]{8})?$/D', DB::selectOne('select current_schema() as name')->name)) {
    throw new RuntimeException('Isolated test database required.');
}
$phone = collect(range(100, 199))->map(fn ($n) => '+12025550'.$n)->diff(User::withTrashed()->whereNotNull('phone')->pluck('phone'))->shuffle()->first();
if (! $phone) {
    throw new RuntimeException('No free test number in the QA schema.');
}
$user = User::factory()->create(['phone' => $phone, 'phone_verified_at' => now(), 'username' => 'qa_'.bin2hex(random_bytes(6))]);
$registration = in_array('--signup', $argv, true) ? 'qa_'.bin2hex(random_bytes(7)).'@example.test' : '';
try {
    $user->profile()->create();
    $user->settings()->create();
    $user->preferences()->create();
    $token = $user->createToken('entry-test', ['mobile'], now()->addMinutes(10));
    $screen = match ($argv[1] ?? '') {
        '--providers' => 'providers', '--retry' => 'retry','--clips' => 'clips','--pages' => 'pages','--detail' => 'detail','--activity' => 'activity', '--messages' => 'messages','--people' => 'people','--reels' => 'reels', '--create' => 'create', '--stories' => 'stories', '--home' => 'home', '--login' => 'login', '--verify' => 'verify', '--privacy' => 'privacy', '--settings' => 'settings', '--options' => 'options', '--saved' => 'saved', '--profile' => 'profile', default => 'entry'
    };
    if (in_array($screen, ['home', 'options'], true)) {
        $author = User::factory()->create();
        $author->settings()->create();
        $captions = $screen === 'home' ? [1 => '🌿 ۱۴۰۵ سلام دنیا!', 2 => 'مرحبا بكم في Karaktar', 3 => 'Hello کابل'] : [];
        for ($i = 0; $i <= 20; $i++) {
            $post = app(Posts::class)->create($author, ['caption' => $captions[$i] ?? 'Bookmark '.$i, 'client_id' => Str::uuid()]);
            $post->forceFill(['created_at' => now()->subMinutes($i)])->save();
            if ($screen === 'home') {
                continue;
            }
            DB::table('post_bookmarks')->insert(['post_id' => $post->id, 'user_id' => $user->id]);
        }
    }
    if (in_array($screen, ['stories', 'reels', 'activity', 'messages', 'people', 'detail', 'pages', 'retry', 'clips'], true)) {
        $author = User::factory()->create(['name' => 'QA Viewer', 'username' => 'viewer_'.bin2hex(random_bytes(4))]);
        $author->profile()->create();
        $author->preferences()->create();
        $author->settings()->create();
        $viewer = $author->createToken('story-viewer', ['mobile'], now()->addMinutes(10));
    }
    if ($screen === 'pages') {
        $author->refresh();
        $user->refresh();
        $peers = [];
        $threads = [];
        for ($i = 0; $i < 26; $i++) {
            $other = User::factory()->create(['name' => 'Connection '.$i, 'username' => 'contact_'.bin2hex(random_bytes(4))]);
            $peers[] = $other;
            $other->settings()->create();
            foreach ([$user, $author] as $owner) {
                DB::table('follows')->insert(['user_id' => $owner->id, 'target_id' => $other->id, 'accepted_at' => now()]);
            }
            $threads[] = app(DirectThreads::class)->resolve($user, $other)->id;
            DB::table('notifications')->insert(['id' => Str::uuid(), 'user_id' => $user->id, 'actor_id' => $other->id, 'kind' => 'follow', 'target_type' => 'user', 'target_id' => $other->refresh()->public_id, 'created_at' => now()->subMinutes($i)]);
        }
        $thread = app(DirectThreads::class)->resolve($user, $author);
        $threads[] = $thread->id;
        for ($i = 0; $i < 42; $i++) {
            Message::forceCreate(['conversation_id' => $thread->id, 'user_id' => $author->id, 'body' => 'History '.$i, 'client_id' => Str::uuid(), 'created_at' => now()->subMinutes($i)]);
        }
        foreach ([$user, $author] as $owner) {
            for ($i = 20; $i >= 0; $i--) {
                $post = app(Posts::class)->create($owner, ['caption' => ($owner->is($user) ? 'Mine ' : 'Peer ').$i, 'client_id' => Str::uuid()]);
                $post->forceFill(['created_at' => now()->subMinutes($i)])->save();
            }
        }
        for ($i = 0; $i < 26; $i++) {
            PostComment::forceCreate(['post_id' => $post->id, 'user_id' => $author->id, 'body' => 'Comment number '.$i, 'created_at' => now()->subMinutes($i)]);
        }
    }
    if ($screen === 'clips') {
        $root = storage_path('framework/testing/browser-media');
        $id = (string) Str::uuid();
        $video = "video/$id.mp4";
        $thumbnail = "video/$id.jpg";
        File::ensureDirectoryExists("$root/video");
        $generated = ["$root/$video", "$root/$thumbnail"];
        (new Process(['ffmpeg', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=144x256:r=24:d=2', '-c:v', 'libx264', "$root/$video", '-frames:v', '1', "$root/$thumbnail"]))->mustRun();
        $file = Media::forceCreate(['user_id' => $user->id, 'purpose' => 'reel', 'object_key' => $video, 'bytes' => filesize("$root/$video"), 'mime' => 'video/mp4', 'duration_ms' => 2000, 'status' => 'ready', 'variants' => ['thumbnail' => $thumbnail]]);
        for ($i = 0; $i < 13; $i++) {
            $reel = Reel::forceCreate(['user_id' => $user->id, 'caption' => 'Clip '.$i, 'client_id' => Str::uuid(), 'created_at' => now()->subMinutes($i)]);
            $reel->media()->attach($file, ['role' => 'video']);
            DB::table('reel_bookmarks')->insert(['user_id' => $user->id, 'reel_id' => $reel->id]);
        }
        $picture = Media::forceCreate(['user_id' => $user->id, 'purpose' => 'story', 'object_key' => $thumbnail, 'bytes' => filesize("$root/$thumbnail"), 'mime' => 'image/jpeg', 'status' => 'ready']);
        for ($i = 0; $i < 2; $i++) {
            $story = Story::forceCreate(['user_id' => $user->id, 'caption' => 'Story '.$i, 'client_id' => Str::uuid(), 'created_at' => now()->subMinutes($i)]);
            $story->media()->attach($picture, ['role' => 'image']);
        }
        DB::table('follows')->insert(['user_id' => $author->id, 'target_id' => $user->id, 'accepted_at' => now()]);
    }
    $test = new Process(['node', 'tests/'.$screen.'.cjs'], base_path('../mobile'), ['KARAKTAR_VIEWER_TOKEN' => $viewer->plainTextToken ?? '', 'KARAKTAR_SIGNUP_EMAIL' => $registration, 'KARAKTAR_EXISTING_USER' => $user->username, 'KARAKTAR_TEST_PHONE' => $user->phone, 'KARAKTAR_TEST_EMAIL' => $user->email, 'KARAKTAR_TEST_TOKEN' => $token->plainTextToken]);
    $test->setTimeout(600);
    try {
        $status = $test->run(fn ($type, $text) => print $text);
    } catch (ProcessTimedOutException) {
        fwrite(STDERR, "Chrome test timed out.\n");
        $status = 1;
    }
} finally {
    if ($registration && ($signup = User::where('email', $registration)->first())) {
        $signup->tokens()->delete();
        $signup->forceDelete();
    }
    foreach (DB::table('media')->where('user_id', $user->id)->pluck('object_key') as $key) {
        if (preg_match('~^video/[a-f0-9-]+\\.mp4$~D', $key)) {
            foreach ([$key, substr($key, 0, -3).'jpg'] as $video) {
                $path = storage_path('framework/testing/browser-media/'.$video);
                if (is_file($path)) {
                    unlink($path);
                }
            }
        }
        if (preg_match('~^(avatar|post|cover|story|chat)/[a-f0-9-]+\.(?:webp|jpg|png)$~D', $key)) {
            $file = storage_path('framework/testing/browser-media/'.$key);
            if (is_file($file)) {
                unlink($file);
            }
        }
    }
    foreach ($generated ?? [] as $file) {
        if (is_file($file)) {
            unlink($file);
        }
    }
    if (isset($threads)) {
        DB::table('conversations')->whereIn('id', $threads)->delete();
        foreach ($peers as $other) {
            $other->forceDelete();
        }
    }
    if (isset($author)) {
        // Only the two users created by this invocation can own this direct thread.
        $pair = [$user->id, $author->id];
        sort($pair);
        DB::table('conversations')->where('direct_key', implode(':', $pair))->delete();
        $author->tokens()->delete();
        $author->forceDelete();
    }
    $user->tokens()->delete();
    $user->forceDelete();
}
exit($status);
