<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->uuid('public_id')->default(DB::raw('gen_random_uuid()'))->unique();
            $t->string('username', 20)->nullable();
            $t->boolean('is_admin')->default(false);
            $t->softDeletesTz();
        });
        DB::statement('CREATE UNIQUE INDEX users_handle ON users (lower(username))');
        DB::statement('CREATE UNIQUE INDEX users_email_ci ON users (lower(email))');

        Schema::create('media', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('purpose');
            $t->string('object_key')->unique();
            $t->string('mime');
            $t->bigInteger('bytes');
            $t->bigInteger('duration_ms')->nullable();
            $t->string('status')->default('pending');
            $t->jsonb('variants')->nullable();
            $t->timestampsTz();
            $t->index(['user_id', 'status']);
        });
        DB::statement("ALTER TABLE media ADD CHECK (bytes > 0 AND (purpose <> 'reel' OR status <> 'ready' OR (duration_ms IS NOT NULL AND duration_ms BETWEEN 1 AND 100000)))");
        foreach (['user_profiles', 'user_settings', 'notification_preferences'] as $table) {
            Schema::create($table, function (Blueprint $t) use ($table) {
                $t->foreignId('user_id')->primary()->constrained()->cascadeOnDelete();
                if ($table === 'user_profiles') {
                    $t->string('bio', 150)->nullable();
                    $t->string('location')->nullable();
                    $t->foreignUuid('avatar_id')->nullable()->constrained('media')->nullOnDelete();
                    $t->timestampTz('verified_at')->nullable();
                } elseif ($table === 'user_settings') {
                    $t->boolean('private_account')->default(false);
                    $t->boolean('show_activity')->default(true);
                    $t->boolean('allow_mentions')->default(true);
                    $t->boolean('message_requests')->default(true);
                } else {
                    $t->boolean('push_notifications')->default(false);
                    $t->boolean('email_updates')->default(false);
                }
                $t->timestampsTz();
            });
        }
        Schema::create('user_devices', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->foreignId('user_id')->index()->constrained()->cascadeOnDelete();
            $t->string('expo_token')->unique();
            $t->timestampsTz();
        });
        Schema::create('identities', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('provider');
            $t->string('subject');
            $t->unique(['provider', 'subject']);
            $t->unique(['user_id', 'provider']);
            $t->timestampsTz();
        });
        foreach (['follows', 'blocks'] as $table) {
            Schema::create($table, function (Blueprint $t) use ($table) {
                $t->foreignId('user_id')->constrained()->cascadeOnDelete();
                $t->foreignId('target_id')->constrained('users')->cascadeOnDelete();
                $t->primary(['user_id', 'target_id']);
                $t->index(['target_id', 'user_id']);
                if ($table === 'follows') {
                    $t->timestampTz('accepted_at')->nullable();
                }
                $t->timestampsTz();
            });
            DB::statement("ALTER TABLE $table ADD CHECK (user_id <> target_id)");
        }
    }

    public function down(): void
    {
        foreach (['blocks', 'follows', 'identities', 'user_devices', 'notification_preferences', 'user_settings', 'user_profiles', 'media'] as $table) {
            Schema::dropIfExists($table);
        }
        DB::statement('DROP INDEX users_email_ci');
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['public_id', 'username', 'is_admin', 'deleted_at']));
    }
};
