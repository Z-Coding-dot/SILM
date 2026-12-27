<?php

namespace App\Http\Requests;

class VerifyRequest extends AccountRequest
{
    public function rules(): array
    {

        return ['challenge' => ['required', 'uuid'], 'code' => ['required', 'string', 'digits:6']];
    }
}
