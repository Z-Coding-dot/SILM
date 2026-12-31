<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Contracts\Broadcasting\ShouldRescue;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;

class ThreadEvent implements ShouldBroadcastNow, ShouldRescue, ShouldDispatchAfterCommit
{
    public function __construct(public string $thread, public string $event, public array $payload) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('conversations.'.$this->thread)];
    }

    public function broadcastAs(): string
    {
        return $this->event;
    }

    public function broadcastWith(): array
    {
        return $this->payload;
    }
}
