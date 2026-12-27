<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['post_comments', 'reel_comments'] as $table) {
            Schema::table($table, function (Blueprint $t) {
                $t->uuid('client_id')->nullable();
                $t->unique(['user_id', 'client_id']);
            });
        }
    }

    public function down(): void
    {
        foreach (['post_comments', 'reel_comments'] as $table) {
            Schema::table($table, fn (Blueprint $t) => $t->dropColumn('client_id'));
        }
    }
};
