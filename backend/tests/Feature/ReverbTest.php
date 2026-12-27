<?php

namespace Tests\Feature;

use App\Models\User;
use App\Services\DirectThreads;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;
use Tests\TestCase;

class ReverbTest extends TestCase
{
    use DatabaseTransactions;

    public function test_private_delivery_over_local_websocket(): void
    {
        $port = random_int(26000, 35000);
        $secret = Str::random(32);
        $key = Str::random(20);
        $file = storage_path('framework/testing/'.Str::uuid());
        $env = ['REVERB_HOST' => '127.0.0.1', 'REVERB_PORT' => (string) $port, 'REVERB_SCHEME' => 'http', 'REVERB_APP_KEY' => $key, 'REVERB_APP_SECRET' => $secret, 'REVERB_APP_ID' => '1234', 'REVERB_ALLOWED_ORIGINS' => 'localhost', 'CACHE_STORE' => 'array'];
        $command = [PHP_BINARY, 'artisan', 'reverb:start', '--env=testing', '--host=127.0.0.1', '--port='.$port];

        config(['broadcasting.default' => 'reverb', 'broadcasting.connections.reverb' => ['driver' => 'reverb', 'app_id' => '1234', 'key' => $key, 'secret' => $secret, 'options' => ['host' => '127.0.0.1', 'port' => $port, 'scheme' => 'http', 'useTLS' => false]]]);
        require base_path('routes/channels.php');
        [$a,$b,$other] = User::factory()->count(3)->create()->map(fn ($u) => $u->refresh());
        $b->settings()->create();
        $thread = app(DirectThreads::class)->resolve($a, $b);
        $channel = 'private-conversations.'.$thread->id;
        $client = new Process(['node', base_path('tests/reverb.cjs'), (string) $port, $key, $channel, $file]);
        $client->setTimeout(20);
        try {
            $server = proc_open($command, [0 => ['pipe', 'r'], 1 => ['file', $file.'.log', 'a'], 2 => ['file', $file.'.log', 'a']], $pipes, base_path(), array_merge(getenv(), $env), ['bypass_shell' => true]);
            $limit = microtime(true) + 10;
            while (microtime(true) < $limit && ! str_contains(file_get_contents($file.'.log'), 'Starting server')) {
                usleep(50000);
            }
            $this->assertStringContainsString('Starting server', file_get_contents($file.'.log'));
            $client->start();
            $this->assertTrue($client->waitUntil(fn ($type, $out) => preg_match('/^\d+\.\d+/', trim($out)) === 1), $client->getErrorOutput());
            $data = ['channel_name' => $channel, 'socket_id' => trim($client->getOutput())];
            $this->withToken($other->createToken('phone')->plainTextToken)->postJson('/api/v1/broadcasting/auth', $data)->assertForbidden();
            $this->app['auth']->forgetGuards();
            $auth = $this->withToken($b->createToken('phone')->plainTextToken)->postJson('/api/v1/broadcasting/auth', $data)->assertOk()->json('auth');
            file_put_contents($file, $auth);
            $this->assertTrue($client->waitUntil(fn ($type, $out) => str_contains($out, 'subscribed')), $client->getErrorOutput());
            $this->app['auth']->forgetGuards();
            $message = $this->withToken($a->createToken('phone')->plainTextToken)->postJson('/api/v1/conversations/'.$thread->id.'/messages', ['client_id' => Str::uuid(), 'body' => 'hello'])->assertCreated()->json('data.id');
            $client->wait();
            $this->assertStringContainsString($message, $client->getOutput(), $client->getErrorOutput());
        } finally {
            if (isset($server) && is_resource($server)) {
                proc_terminate($server);
                fclose($pipes[0]);
                proc_close($server);
            }
            if (is_file($file.'.log')) {
                unlink($file.'.log');
            }
            $client->stop(0);
            if (is_file($file)) {
                unlink($file);
            }
        }
    }
}
