<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SendMessageRequest extends FormRequest
{
    public function rules(): array
    {
        return ['reply_to_id' => 'nullable|uuid', 'client_id' => 'required|uuid', 'body' => 'nullable|string|max:1000|required_without:attachment_id', 'attachment_id' => 'nullable|uuid|required_without:body', 'post_id' => 'nullable|uuid|prohibits:reel_id', 'reel_id' => 'nullable|uuid|prohibits:post_id'];
    }
}
