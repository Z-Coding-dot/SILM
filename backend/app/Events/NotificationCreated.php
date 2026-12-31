<?php

namespace App\Events;

use Illuminate\Broadcasting\PrivateChannel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcastNow;
use Illuminate\Contracts\Broadcasting\ShouldRescue;
use Illuminate\Contracts\Events\ShouldDispatchAfterCommit;

class NotificationCreated implements ShouldBroadcastNow, ShouldRescue, ShouldDispatchAfterCommit
{
    public function __construct(private string $recipient, public string $id, private string $kind, private string $targetType) {}

    public function broadcastOn(): array
    {
        return [new PrivateChannel('users.'.$this->recipient)];
    }

    public function broadcastAs(): string
    {
        return 'notification.created';
    }

    public function broadcastWith(): array
    {
        return ['id' => $this->id, 'kind' => $this->kind, 'target_type' => $this->targetType];
    }
}
