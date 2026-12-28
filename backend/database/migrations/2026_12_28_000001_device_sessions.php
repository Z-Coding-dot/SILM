<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('user_devices', fn (Blueprint $t) => $t->foreignId('access_token_id')->nullable()->index()->constrained('personal_access_tokens')->cascadeOnDelete());
    }

    public function down(): void
    {
        Schema::table('user_devices', fn (Blueprint $t) => $t->dropConstrainedForeignId('access_token_id'));
    }
};
