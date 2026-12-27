<?php

// Run from backend with the isolated database and local test servers described in docs/deployment.md.
use App\Models\User;
use Illuminate\Contracts\Console\Kernel;
use Illuminate\Support\Facades\DB;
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
    $test = new Process(['node', in_array('--login', $argv, true) ? 'tests/login.cjs' : (in_array('--verify', $argv, true) ? 'tests/verify.cjs' : 'tests/entry.cjs')], base_path('../mobile'), ['SILM_SIGNUP_EMAIL' => $registration, 'SILM_EXISTING_USER' => $user->username, 'SILM_TEST_PHONE' => $user->phone, 'SILM_TEST_EMAIL' => $user->email, 'SILM_TEST_TOKEN' => $token->plainTextToken]);
    $test->setTimeout(400);
    $status = $test->run(fn ($type, $text) => print $text);
} finally {
    if ($registration && ($signup = User::where('email', $registration)->first())) {
        $signup->tokens()->delete();
        $signup->forceDelete();
    }
    $user->tokens()->delete();
    $user->forceDelete();
}
exit($status);
