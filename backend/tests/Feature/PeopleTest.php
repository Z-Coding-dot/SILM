<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Tests\TestCase;

class PeopleTest extends TestCase
{
    use DatabaseTransactions;

    private function member(bool $private = false): User
    {
        $u = User::factory()->create()->refresh();
        $u->settings()->create();
        $u->settings()->update(['private_account' => $private]);
        $u->profile()->create();
        $u->profile()->update(['bio' => 'Member bio']);

        return $u;
    }

    private function loginAs(User $user): void
    {
        $this->app['auth']->forgetGuards();
        $this->withToken($user->createToken('phone')->plainTextToken);
    }

    public function test_private_requests_and_authorization(): void
    {
        $a = $this->member();
        $b = $this->member(true);
        $path = '/api/v1/users/'.$b->public_id;
        $request = '/api/v1/me/follow-requests/'.$a->public_id;
        $this->getJson($path)->assertOk()->assertJsonMissingPath('data.email')->assertJsonPath('meta.bio', null);
        $this->putJson($path.'/follow')->assertUnauthorized();
        $this->loginAs($a);
        $this->putJson($path.'/follow')->assertOk()->assertJsonPath('data.state', 'pending');
        $this->putJson($path.'/follow')->assertOk();
        $this->assertDatabaseCount('notifications', 1);
        $this->getJson($path.'/followers')->assertForbidden();
        $this->getJson($path)->assertJsonPath('meta.relationship', 'pending');
        $this->loginAs($this->member());
        $this->putJson($request)->assertNotFound();
        $this->loginAs($b);
        $this->getJson('/api/v1/me/follow-requests')->assertOk()->assertJsonPath('data.0.id', $a->public_id);
        $this->putJson($request)->assertOk();
        $this->putJson($request)->assertOk();
        $this->loginAs($a);
        $this->getJson($path)->assertJsonPath('meta.bio', 'Member bio')->assertJsonPath('meta.followers', 1);
        $this->getJson($path.'/followers')->assertJsonPath('data.0.id', $a->public_id);
        $this->deleteJson($path.'/follow')->assertOk();
        $this->getJson($path)->assertJsonPath('meta.bio', null);
        $this->putJson($path.'/follow')->assertOk();
        $this->loginAs($b);
        $this->deleteJson($request)->assertOk();
        $this->assertDatabaseCount('follows', 0);
    }

    public function test_mutual_follow_block_and_unblock(): void
    {
        $a = $this->member();
        $b = $this->member();
        $first = '/api/v1/users/'.$a->public_id;
        $second = '/api/v1/users/'.$b->public_id;
        $this->loginAs($a);
        $this->putJson($first.'/follow')->assertUnprocessable();
        $this->putJson($second.'/follow')->assertJsonPath('data.state', 'following');
        $this->getJson($first.'/following')->assertJsonPath('data.0.id', $b->public_id);
        $this->loginAs($b);
        $this->putJson($first.'/follow')->assertOk();
        $this->putJson($first.'/block')->assertOk();
        $this->getJson('/api/v1/me/blocks')->assertJsonPath('data.0.id', $a->public_id);
        $this->assertDatabaseCount('follows', 0);
        $this->assertDatabaseCount('notifications', 0);
        $this->getJson($first)->assertNotFound();
        $this->loginAs($a);
        $this->getJson($second)->assertNotFound();
        $this->putJson($second.'/follow')->assertNotFound();
        $this->deleteJson($second.'/block')->assertOk();
        $this->getJson($second)->assertNotFound();
        $this->loginAs($b);
        $this->deleteJson($first.'/block')->assertOk();
        $this->getJson($first)->assertOk()->assertJsonPath('meta.relationship', 'none');
    }
}
