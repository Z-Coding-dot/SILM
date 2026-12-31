<?php

namespace App\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class AccountCode extends Notification
{
    public function __construct(public readonly string $code, public readonly string $purpose) {}

    public function via(object $user): array
    {
        return ['mail'];
    }

    public function toMail(object $user): MailMessage
    {
        $name = config('app.name');

        return (new MailMessage)->subject($name.' account verification')
            ->line($this->purpose === 'reset' ? "Reset your $name password." : "Verify your $name email.")
            ->line('Your code is '.$this->code.'. It expires in 10 minutes.')->line('Never share this code.');
    }
}
