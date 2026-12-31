<?php

namespace App\Jobs;

use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class ExpoDelivery implements ShouldQueue
{
    use Queueable;

    public int $tries = 4;

    public array $backoff = [30, 120, 600];

    public function __construct(public string $notification, public string $device, public ?string $ticket = null, public ?string $fingerprint = null) {}

    public function handle(): void
    {
        $row = DB::table('user_devices as d')->join('notifications as n', 'n.user_id', '=', 'd.user_id')
            ->join('personal_access_tokens as token', 'token.id', '=', 'd.access_token_id')
            ->where(fn ($q) => $q->whereNull('token.expires_at')->orWhere('token.expires_at', '>', now()))
            ->join('notification_preferences as p', 'p.user_id', '=', 'n.user_id')
            ->where('d.id', $this->device)->where('n.id', $this->notification)->where('p.push_notifications', true)
            ->first(['d.expo_token', 'n.read_at', 'n.kind', 'n.target_type']);
        if (! $row) {
            return;
        }
        $hash = hash('sha256', $row->expo_token);
        $http = Http::timeout(10)->acceptJson()->withoutRedirecting();
        if ($token = config('services.expo.access_token')) {
            $http = $http->withToken($token);
        }
        $url = 'https://exp.host/--/api/v2/push/';
        if ($this->ticket) {
            if ($this->fingerprint !== $hash) {
                return;
            }
            $receipt = $http->post($url.'getReceipts', ['ids' => [$this->ticket]])->throw()->json('data')[$this->ticket] ?? null;
            if (! $receipt) {
                throw new \RuntimeException('Receipt unavailable.');
            }
        } else {
            if ($row->read_at) {
                return;
            }
            $body = match ($row->kind) {
                'message' => 'You have a new message.',
                'story_reply' => 'Someone replied to your story.',
                'published' => "Your {$row->target_type} is live.",
                'like' => "Someone liked your {$row->target_type}.",
                'comment' => "Someone commented on your {$row->target_type}.",
                'reply' => 'Someone replied to your comment.',
                default => 'You have new activity.',
            };
            $payload = ['to' => $row->expo_token, 'title' => config('app.name'), 'body' => $body, 'data' => ['notification_id' => $this->notification]];
            if (in_array($row->kind, ['message', 'story_reply'], true)) {
                $payload['sound'] = 'default';
                $payload['channelId'] = 'messages';
            }
            $receipt = $http->post($url.'send', [$payload])->throw()->json('data.0');
            if (isset($receipt['id'])) {
                self::dispatch($this->notification, $this->device, $receipt['id'], $hash)->delay(now()->addMinutes(15));

                return;
            }
        }
        if (($receipt['details']['error'] ?? null) === 'DeviceNotRegistered') {
            DB::table('user_devices')->where('id', $this->device)->where('expo_token', $row->expo_token)->delete();
        } elseif (($receipt['status'] ?? null) !== 'ok') {
            throw new \RuntimeException('Expo delivery failed.');
        }
    }
}
