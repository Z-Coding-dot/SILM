<?php

namespace App\Http\Requests;

class ResendRequest extends AccountRequest
{
    public function rules(): array
    {

        return ['challenge' => ['required', 'uuid']];
    }
}
