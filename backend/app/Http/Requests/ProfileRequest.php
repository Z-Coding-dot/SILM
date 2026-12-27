<?php

namespace App\Http\Requests;

use Illuminate\Validation\Rule;

class ProfileRequest extends AccountRequest
{
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:40'],
            'username' => ['sometimes', 'required', 'string', 'regex:/^[a-z0-9._]{3,20}$/D', Rule::unique('users')->ignore($this->user())],
            'bio' => ['sometimes', 'nullable', 'string', 'max:150'],
            'location' => ['sometimes', 'nullable', 'string', 'max:160'],
            'avatar_id' => ['sometimes', 'nullable', 'uuid', Rule::exists('media', 'id')->where('user_id', $this->user()->id)->where('purpose', 'avatar')->where('status', 'ready')],
        ];
    }
}
