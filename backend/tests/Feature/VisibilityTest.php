<?php

namespace Tests\Feature;

use App\Models\Post;
use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class VisibilityTest extends TestCase
{
    use DatabaseTransactions;

    public function test_pending_accepted_and_blocked_visibility(): void
    {
        $owner = User::factory()->create();
        $reader = User::factory()->create();
        $owner->settings()->create();
        $post = Post::forceCreate(['user_id' => $owner->id, 'client_id' => Str::uuid(), 'caption' => 'test']);
        $this->assertTrue(Post::visibleTo(null)->whereKey($post)->exists());
        $this->assertTrue($owner->can('update', $post));
        $this->assertFalse($reader->can('delete', $post));
        $owner->settings()->update(['private_account' => true]);
        $edge = ['user_id' => $reader->id, 'target_id' => $owner->id];
        DB::table('follows')->insert($edge);
        $this->assertFalse($reader->can('view', $post));
        DB::table('follows')->where($edge)->update(['accepted_at' => now()]);
        $this->assertTrue($reader->can('view', $post));
        $owner->blocked()->attach($reader);
        $this->assertFalse($reader->can('view', $post));
    }
}
