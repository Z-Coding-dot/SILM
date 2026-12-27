<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rules\Password;

class RegisterRequest extends AccountRequest
{
    public function rules(): array
    {
        $email = ['required', 'email', 'max:254'];
        $username = ['required', 'string', 'regex:/^[a-z0-9._]{3,20}$/D'];
        $password = ['required', 'string', 'max:72', Password::min(8)->letters()->numbers(), function ($key, $value, $fail) {
            if (is_string($value) && strlen($value) > 72) {
                $fail('Use at most 72 bytes.');
            }
        }];

        return ['name' => ['required', 'string', 'min:2', 'max:40'], 'username' => [...$username, 'unique:users'], 'email' => [...$email, 'unique:users'], 'password' => $password, 'accepted' => ['accepted']];
    }
}
