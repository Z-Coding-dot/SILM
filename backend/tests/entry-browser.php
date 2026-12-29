<?php

// Run from backend with the isolated database and local test servers described in docs/deployment.md.
use App\Models\User;
use App\Services\Posts;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

require __DIR__.'/../vendor/autoload.php';
$app = require __DIR__.'/../bootstrap/app.php';
$app->loadEnvironmentFrom('.env.testing');
$app->make(Kernel::class)->bootstrap();
if (! $app->environment('testing') || DB::connection()->getDatabaseName() !== 'silm_test') {
    throw new RuntimeException('Isolated test database required.');
}
$user = User::factory()->create(['phone' => '+12025550'.random_int(100, 199), 'phone_verified_at' => now(), 'username' => 'qa_'.bin2hex(random_bytes(6))]);
$registration = in_array('--signup', $argv, true) ? 'qa_'.bin2hex(random_bytes(7)).'@example.test' : '';
try {
    $user->profile()->create();
    $user->settings()->create();
    $user->preferences()->create();
    $token = $user->createToken('entry-test', ['mobile'], now()->addMinutes(10));
    $screen = match ($argv[1] ?? '') {
        '--detail'=>'detail','--activity' => 'activity', '--messages' => 'messages','--people' => 'people','--reels' => 'reels', '--create' => 'create', '--stories' => 'stories', '--home' => 'home', '--login' => 'login', '--verify' => 'verify', '--privacy' => 'privacy', '--settings' => 'settings', '--options' => 'options', '--saved' => 'saved', '--profile' => 'profile', default => 'entry'
    };
    if (in_array($screen, ['home', 'options'], true)) {
        $author = User::factory()->create();
        $author->settings()->create();
        for ($i = 0; $i <= 20; $i++) {
            $post = app(Posts::class)->create($author, ['caption' => 'Bookmark '.$i, 'client_id' => Str::uuid()]);
            $post->forceFill(['created_at' => now()->subMinutes($i)])->save();
            if ($screen === 'home') {
                continue;
            }
            DB::table('post_bookmarks')->insert(['post_id' => $post->id, 'user_id' => $user->id]);
        }
    }
    if (in_array($screen, ['stories', 'reels', 'activity', 'messages', 'people','detail'], true)) {
        $author = User::factory()->create(['name' => 'QA Viewer', 'username' => 'viewer_'.bin2hex(random_bytes(4))]);
        $author->profile()->create();
        $author->preferences()->create();
        $author->settings()->create();
        $viewer = $author->createToken('story-viewer', ['mobile'], now()->addMinutes(10));
    }
    $test = new Process(['node', 'tests/'.$screen.'.cjs'], base_path('../mobile'), ['SILM_VIEWER_TOKEN' => $viewer->plainTextToken ?? '', 'SILM_SIGNUP_EMAIL' => $registration, 'SILM_EXISTING_USER' => $user->username, 'SILM_TEST_PHONE' => $user->phone, 'SILM_TEST_EMAIL' => $user->email, 'SILM_TEST_TOKEN' => $token->plainTextToken]);
    $test->setTimeout(400);
    $status = $test->run(fn ($type, $text) => print $text);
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
        if (preg_match('~^(avatar|post|cover|story|chat)/[a-f0-9-]+\.webp$~D', $key)) {
            $file = storage_path('framework/testing/browser-media/'.$key);
            if (is_file($file)) {
                unlink($file);
            }
        }
    }
    if (isset($author)) {
        $author->tokens()->delete();
        $author->forceDelete();
    }
    $user->tokens()->delete();
    $user->forceDelete();
}
exit($status);
