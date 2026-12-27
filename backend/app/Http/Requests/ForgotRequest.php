<?php

namespace App\Http\Requests;

class ForgotRequest extends AccountRequest
{
    public function rules(): array
    {
        return ['contact' => ['bail', 'required', 'string', 'max:254', function ($key, $value, $fail) {
            if (! filter_var($value, FILTER_VALIDATE_EMAIL) && ! preg_match('/^\+[1-9][0-9]{7,14}$/D', $value)) {
                $fail('Enter your email or verified phone with country code.');
            }
        }]];
    }
}
