<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const ACTIONS = [
        'post' => ['likes', 'bookmarks', 'reposts', 'shares', 'interests'],
        'reel' => ['likes', 'bookmarks', 'reposts', 'shares', 'interests', 'views'],
        'story' => ['likes', 'views'],
    ];

    private function create(string $table, string $fields): void
    {
        DB::statement("CREATE TABLE $table (
            id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now(),
            $fields
        )");
    }

    public function up(): void
    {
        $owner = 'user_id bigint NOT NULL REFERENCES users ON DELETE CASCADE';
        $media = 'media_id uuid NOT NULL REFERENCES media ON DELETE CASCADE';
        $this->create('hashtags', 'name text UNIQUE NOT NULL');
        foreach (self::ACTIONS as $kind => $actions) {
            $table = $kind === 'story' ? 'stories' : $kind.'s';
            $key = $kind.'_id';
            $ref = "$key uuid NOT NULL REFERENCES $table ON DELETE CASCADE";
            $extra = match ($kind) {
                'story' => "expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'), CHECK (length(caption)<=160)",
                'reel' => 'audio_title text, CHECK (length(caption)<=500)',
                'post' => 'photo_ratio real CHECK (photo_ratio > 0)',
            };
            $this->create($table, "$owner, caption text NOT NULL DEFAULT '', place text,
                audience text NOT NULL DEFAULT 'Everyone' CHECK (audience IN ('Everyone','Followers')),
                client_id uuid NOT NULL, UNIQUE(user_id,client_id), deleted_at timestamptz, $extra");
            DB::statement("CREATE INDEX {$table}_feed ON $table(created_at DESC,id) WHERE deleted_at IS NULL");
            DB::statement("CREATE INDEX {$table}_author ON $table(user_id,created_at DESC)");
            $this->create($kind.'_media', "$ref, $media, role text NOT NULL, position smallint NOT NULL DEFAULT 0,
                UNIQUE($key,role,position), UNIQUE($key,media_id)");
            foreach ($actions as $action) {
                $fields = match ($action) {
                    'shares' => 'client_id uuid NOT NULL, UNIQUE(user_id,client_id)',
                    'interests' => "value text NOT NULL CHECK (value IN ('more','less')), UNIQUE(user_id,$key)",
                    'views' => "watched_ms integer CHECK (watched_ms >= 0), UNIQUE(user_id,$key)",
                    default => "UNIQUE(user_id,$key)",
                };
                $this->create($kind.'_'.$action, "$owner, $ref, $fields");
                DB::statement("CREATE INDEX {$kind}_{$action}_target ON {$kind}_{$action}($key)");
            }
            if ($kind === 'story') {
                continue;
            }
            DB::statement("CREATE INDEX {$table}_search ON $table USING gin(to_tsvector('simple',caption))");
            $this->create($kind.'_hashtags', "$ref, hashtag_id uuid NOT NULL REFERENCES hashtags ON DELETE CASCADE, UNIQUE($key,hashtag_id)");
            $comments = $kind.'_comments';
            $this->create($comments, "$owner, $ref, body text NOT NULL CHECK (btrim(body) <> ''),
                parent_id uuid, deleted_at timestamptz, UNIQUE(id,$key),
                FOREIGN KEY(parent_id,$key) REFERENCES $comments(id,$key) ON DELETE CASCADE");
            DB::statement("CREATE INDEX {$comments}_thread ON $comments($key,created_at)");
            $this->create($kind === 'post' ? 'comment_likes' : 'reel_comment_likes',
                "$owner, comment_id uuid NOT NULL REFERENCES $comments ON DELETE CASCADE, UNIQUE(comment_id,user_id)");
        }
        DB::statement('CREATE INDEX stories_expiry ON stories(expires_at)');
        $this->create('conversations', 'direct_key text NOT NULL UNIQUE');
        $thread = 'conversation_id uuid NOT NULL REFERENCES conversations ON DELETE CASCADE';
        $this->create('conversation_participants', "$thread, $owner, archived_at timestamptz, UNIQUE(conversation_id,user_id)");
        DB::statement('CREATE INDEX participant_inbox ON conversation_participants(user_id,archived_at)');
        $this->create('messages', "$thread, $owner, body varchar(1000), client_id uuid NOT NULL,
            post_id uuid REFERENCES posts ON DELETE SET NULL, reel_id uuid REFERENCES reels ON DELETE SET NULL,
            UNIQUE(user_id,client_id), FOREIGN KEY(conversation_id,user_id) REFERENCES conversation_participants(conversation_id,user_id) ON DELETE CASCADE");
        DB::statement('CREATE INDEX messages_history ON messages(conversation_id,created_at DESC,id)');
        $message = 'message_id uuid NOT NULL REFERENCES messages ON DELETE CASCADE';
        $this->create('message_attachments', "$message, $media, UNIQUE(message_id,media_id)");
        $this->create('message_reads', "$message, $owner, UNIQUE(message_id,user_id)");
        $this->create('story_replies', "$message UNIQUE, story_id uuid NOT NULL REFERENCES stories ON DELETE CASCADE");
        $this->create('notifications', "$owner, actor_id bigint REFERENCES users ON DELETE SET NULL,
            kind text NOT NULL, target_type text, target_id uuid, read_at timestamptz");
        DB::statement('CREATE INDEX notifications_inbox ON notifications(user_id,created_at DESC)');
        $this->create('reports', "$owner, target_type text NOT NULL, target_id uuid NOT NULL,
            reason text, status text NOT NULL DEFAULT 'pending', UNIQUE(user_id,target_type,target_id)");
    }

    public function down(): void
    {
        foreach (['reports', 'notifications', 'story_replies', 'message_reads', 'message_attachments', 'messages',
            'conversation_participants', 'conversations', 'comment_likes', 'reel_comment_likes'] as $table) {
            DB::statement("DROP TABLE $table");
        }
        foreach (self::ACTIONS as $kind => $actions) {
            foreach ([...$actions, 'media', 'hashtags', 'comments'] as $suffix) {
                DB::statement("DROP TABLE IF EXISTS {$kind}_{$suffix}");
            }
            DB::statement($kind === 'story' ? 'DROP TABLE stories' : "DROP TABLE {$kind}s");
        }
        DB::statement('DROP TABLE hashtags');
    }
};
