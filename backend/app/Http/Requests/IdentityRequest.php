<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IdentityRequest extends FormRequest
{
    public function rules(): array
    {
        return ['proof' => ['required_with:ticket', 'string', 'size:64'], 'ticket' => ['required_without:identity_token', 'string', 'size:64', 'prohibits:identity_token,nonce'], 'identity_token' => ['required_without:ticket', 'string', 'max:10000'], 'nonce' => ['required_without:ticket', 'string', 'size:64'], 'username' => ['sometimes', 'string', 'regex:/^[a-zA-Z0-9._]{3,20}$/D'], 'name' => ['sometimes', 'string', 'min:2', 'max:40'], 'accepted' => ['sometimes', 'accepted']];
    }
}
