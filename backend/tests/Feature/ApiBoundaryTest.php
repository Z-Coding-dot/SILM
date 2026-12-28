<?php

namespace Tests\Feature;

use Tests\TestCase;

class ApiBoundaryTest extends TestCase
{
    public function test_health_contract_and_origin_filter(): void
    {
        config(['cors.allowed_origins' => ['https://app.example']]);
        $this->getJson('/api/v1/health', ['Origin' => 'https://app.example'])
            ->assertOk()->assertExactJson(['data' => ['status' => 'ok']])
            ->assertHeader('Access-Control-Allow-Origin', 'https://app.example');
        $this->getJson('/api/v1/health', ['Origin' => 'https://other.example'])
            ->assertHeader('Access-Control-Allow-Origin', 'https://app.example');
    }

    public function test_unauthenticated_api_without_accept_header_does_not_redirect(): void
    {
        $this->get('/api/v1/me/preferences')->assertUnauthorized()->assertJsonStructure(['message']);
    }

    public function test_unknown_api_routes_return_json(): void
    {
        $this->get('/api/v1/missing')->assertNotFound()->assertJsonStructure(['message']);
    }
}
