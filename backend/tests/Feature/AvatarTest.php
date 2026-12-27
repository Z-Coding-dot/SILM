<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AvatarTest extends TestCase
{
    use DatabaseTransactions;

    public function test_avatar_and_account_removal(): void
    {
        Storage::fake('s3');
        $user = User::factory()->create();
        $user->profile()->create();
        $this->withToken($user->createToken('phone')->plainTextToken);
        $this->postJson('/api/v1/media', ['purpose' => 'avatar', 'file' => UploadedFile::fake()->createWithContent('invalid.png', 'text')])->assertUnprocessable();
        $id = $this->postJson('/api/v1/media', ['purpose' => 'avatar', 'file' => UploadedFile::fake()->image('photo.png', 100, 80)])->assertCreated()->json('data.id');
        $this->patchJson('/api/v1/me', ['avatar_id' => $id])->assertJsonPath('data.avatar_id', $id);
        $this->deleteJson('/api/v1/media/'.$id)->assertConflict();
        $this->patchJson('/api/v1/me', ['avatar_id' => null])->assertOk();
        $this->deleteJson('/api/v1/media/'.$id)->assertAccepted();
        $this->assertDatabaseMissing('media', ['id' => $id]);
        $this->deleteJson('/api/v1/me', ['confirm' => true, 'password' => 'incorrect'])->assertUnprocessable();
        $this->deleteJson('/api/v1/me', ['confirm' => true, 'password' => 'password'])->assertNoContent();
        $this->assertSoftDeleted($user);
        $this->assertSame(0, $user->tokens()->count());
    }
}
