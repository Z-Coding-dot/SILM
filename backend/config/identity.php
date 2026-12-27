<?php

return [
    'google' => [
        'clients' => array_filter(array_map('trim', explode(',', env('GOOGLE_CLIENT_IDS', '')))),
        'issuers' => ['https://accounts.google.com', 'accounts.google.com'],
        'keys' => 'https://www.googleapis.com/oauth2/v3/certs',
    ],
    'apple' => [
        'clients' => array_filter(array_map('trim', explode(',', env('APPLE_CLIENT_IDS', '')))),
        'issuers' => ['https://appleid.apple.com'],
        'keys' => 'https://appleid.apple.com/auth/keys',
    ],
];
