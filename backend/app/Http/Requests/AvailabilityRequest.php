<?php

namespace App\Http\Requests;

class AvailabilityRequest extends AccountRequest
{
    public function rules(): array
    {
        $username = ['required', 'string', 'regex:/^[a-z0-9._]{3,20}$/D'];

        return ['username' => $username];
    }
}
