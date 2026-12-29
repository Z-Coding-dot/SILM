<?php

return [
    'web_return' => env('IDENTITY_WEB_RETURN'),
    'google' => [
        'web_id' => env('GOOGLE_WEB_ID'), 'secret' => env('GOOGLE_WEB_SECRET'), 'authorize' => 'https://accounts.google.com/o/oauth2/v2/auth', 'token' => 'https://oauth2.googleapis.com/token',
        'clients' => array_filter(array_map('trim', explode(',', env('GOOGLE_CLIENT_IDS', '')))),
        'issuers' => ['https://accounts.google.com', 'accounts.google.com'],
        'keys' => 'https://www.googleapis.com/oauth2/v3/certs',
    ],
    'apple' => [
        'web_id' => env('APPLE_SERVICE_ID'), 'secret' => env('APPLE_CLIENT_SECRET'), 'authorize' => 'https://appleid.apple.com/auth/authorize', 'token' => 'https://appleid.apple.com/auth/token',
        'clients' => array_filter(array_map('trim', explode(',', env('APPLE_CLIENT_IDS', '')))),
        'issuers' => ['https://appleid.apple.com'],
        'keys' => 'https://appleid.apple.com/auth/keys',
    ],
];
