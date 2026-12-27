<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class PreferencesRequest extends FormRequest
{
    public function rules(): array
    {
        return array_fill_keys(['privateAccount', 'showActivity', 'allowMentions', 'messageRequests', 'pushNotifications', 'emailUpdates'], ['sometimes', 'boolean']);
    }
}
