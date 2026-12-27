<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

abstract class AccountRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        foreach (['email', 'contact', 'username'] as $key) {
            if (is_string($this->input($key))) {
                $this->merge([$key => strtolower(trim($this->input($key)))]);
            }
        }
    }
}
