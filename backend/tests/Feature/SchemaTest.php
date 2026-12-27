<?php

namespace Tests\Feature;

use App\Models\User;
use Filament\Facades\Filament;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class SchemaTest extends TestCase
{
    use DatabaseTransactions;

    public function test_admin_requires_verified_admin_flag(): void
    {
        $user = User::factory()->create();
        $panel = Filament::getPanel('admin');
        $this->assertFalse($user->canAccessPanel($panel));
        $user->is_admin = true;
        $this->assertTrue($user->canAccessPanel($panel));
        $user->email_verified_at = null;
        $this->assertFalse($user->canAccessPanel($panel));
    }

    public function test_reel_boundary_in_milliseconds(): void
    {
        $record = ['id' => Str::uuid(), 'user_id' => User::factory()->create()->id,
            'purpose' => 'reel', 'mime' => 'video/mp4', 'object_key' => Str::random(),
            'bytes' => 1, 'duration_ms' => 100000, 'status' => 'ready'];
        $this->assertTrue(DB::table('media')->insert($record));
        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('23514');
        DB::table('media')->where('id', $record['id'])->update(['duration_ms' => 100001]);
    }

    public function test_nonparticipant_cannot_insert_message(): void
    {
        $thread = DB::table('conversations')->insertGetId(['direct_key' => Str::random()]);
        $this->expectException(QueryException::class);
        $this->expectExceptionMessage('23503');
        DB::table('messages')->insert(['conversation_id' => $thread, 'body' => 'hello',
            'user_id' => User::factory()->create()->id, 'client_id' => Str::uuid()]);
    }
}
