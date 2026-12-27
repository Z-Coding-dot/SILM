<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StorePostRequest extends FormRequest
{
    public function rules(): array
    {
        return ['client_id' => 'required|uuid', 'caption' => 'nullable|string|max:5000|required_without:media_ids', 'media_ids' => 'nullable|array|list|max:10|required_without:caption', 'media_ids.*' => 'required|uuid|distinct:ignore_case', 'place' => 'nullable|string|max:255', 'photo_ratio' => 'nullable|numeric|min:0.05|max:20', 'audience' => 'sometimes|in:Everyone,Followers'];
    }
}
