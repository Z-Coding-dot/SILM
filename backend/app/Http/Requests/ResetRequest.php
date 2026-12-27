<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rules\Password;

class ResetRequest extends AccountRequest
{
    public function rules(): array
    {
        $password = ['required', 'string', 'max:72', Password::min(8)->letters()->numbers(), function ($key, $value, $fail) {
            if (is_string($value) && strlen($value) > 72) {
                $fail('Use at most 72 bytes.');
            }
        }];

        return ['grant' => ['required', 'uuid'], 'password' => [...$password, 'confirmed']];
    }
}
