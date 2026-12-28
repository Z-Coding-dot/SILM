# PostgreSQL relationships

The Laravel migrations in backend/database/migrations are authoritative. Use the public UUID for users outside the database. Internal bigint keys join account rows. Social entities use UUIDs. PostgreSQL indexes lowercased email and username uniquely, including soft-deleted users.

|Parent|Children and constraints|
|---|---|
|users|One profile, settings row and notification preference row keyed by user_id. Device registrations reference the signing session via nullable access_token_id with cascading deletion. Many devices, identities, challenges and Sanctum tokens. Provider and subject are unique together. Challenges have one current row per user and purpose.|
|users to users|Directed follows and blocks have unique pairs and reject self edges. A null accepted_at is pending.|
|users to media|Private object key, purpose, MIME, size, processing status and variants. Profile avatar references media. Ready reel metadata requires 1 through 100000 ms. Actual stream probing remains outstanding.|
|users to posts, reels, stories|Unique creation client ID per owner and type. Indexed author chronology and live feed. Stories expire after 24 hours. Posts and reels have simple-language GIN caption indexes.|
|content to media|post_media, reel_media and story_media enforce role and position uniqueness. Post and reel hashtag pivots reference hashtags.|
|content to users|Per-kind likes, bookmarks, reposts, interests, shares and views as applicable. Shares use request IDs. Views currently store one row per viewer and target.|
|posts and reels to comments|Each comment has an author, optional same-thread parent and soft deletion. comment_likes and reel_comment_likes deduplicate reactions.|
|conversations to users|Unique direct key and participant pair. Participants have optional archive time. Messages reference both thread and participant. Attachments reference media, reads are unique per message and reader, story replies join a story to a message.|
|users to notifications and reports|Recipient timeline and read timestamp. Reports deduplicate reporter and target. Typed UUID targets require service validation before use.|

Hard deletes cascade dependent rows where defined. Avatar and message context foreign keys become null when targets disappear. Soft deletes require query filtering. Object storage cleanup is separate. The custom notifications table needs a dedicated writer and reader before use with application events.

The comment retry migration adds unique (user_id, client_id) keys to both comment tables. API clients must submit a request UUID. Conversation read rows are created for received messages through the supplied high-water mark. Reel views keep the highest watched duration for each user and video. Media processing uses pending, ready, rejected, failed and deleting states.
