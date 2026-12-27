<?php

namespace App\Http\Requests;

class LoginRequest extends AccountRequest
{
    public function rules(): array
    {
        $email = ['required', 'email', 'max:254'];

        return ['email' => $email, 'password' => ['required', 'string', 'min:8', 'max:72']];
    }
}
