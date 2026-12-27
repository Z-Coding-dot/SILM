<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class IdentityRequest extends FormRequest
{
    public function rules(): array
    {
        return ['identity_token' => ['required', 'string', 'max:10000'], 'nonce' => ['required', 'string', 'size:64'], 'username' => ['sometimes', 'string', 'regex:/^[a-zA-Z0-9._]{3,20}$/D'], 'name' => ['sometimes', 'string', 'min:2', 'max:40'], 'accepted' => ['sometimes', 'accepted']];
    }
}
