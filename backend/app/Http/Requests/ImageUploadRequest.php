<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ImageUploadRequest extends FormRequest
{
    public function rules(): array
    {
        return ['purpose' => ['required', 'in:avatar,post,story,chat,cover'], 'file' => ['bail', 'required', 'file', 'max:5120', 'image', 'mimes:jpeg,png,webp', 'extensions:jpg,jpeg,png,webp', 'dimensions:max_width=4096,max_height=4096']];
    }
}
