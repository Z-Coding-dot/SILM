# Karaktar API development reference

[OpenAPI JSON](openapi.json) is generated from Laravel routes. From backend run php artisan scramble:export --path=../docs/openapi.json. Local interactive documentation is at /docs/api. All paths below are relative to /api/v1. Send Accept application/json and a bearer token on protected routes.

|Method and path|Behavior|
|---|---|
|GET /health|HTTP liveness only|
|GET /users/availability?username=...|Returns data.available|
|POST /auth/register|Send name, username, email, password and accepted=true. Returns 201 with data.challenge|
|POST /auth/login|Send email and password. Verified accounts receive data.user, token and expires_at for 30 days. Unverified accounts receive 202 with a challenge|
|POST /auth/forgot-password|Email in contact. Returns 202 and opaque challenge. SMS unavailable|
|POST /auth/resend|Send challenge and replace it with returned challenge|
|POST /auth/verify|Send challenge and six-digit code string. Ten-minute window and five attempts. Email verification returns verified, user, token and expires_at immediately. Recovery returns only a five-minute reset grant|
|POST /auth/reset-password|Send grant, password and password_confirmation. Success revokes tokens and sessions|
|POST /auth/{provider}/start|Supply web as a boolean. Open data.url in a system browser. Keep data.proof in memory until the callback. The return URL is fixed by the server|
|GET /auth/google/callback or POST /auth/apple/callback|One-use state and authorization code. Redirects to the app with a short-lived ticket. Use ticket and proof in place of identity_token and nonce for sign-in or linking|
|PUT /me/presence|Bearer. Send active (boolean) and optional peers (up to 100 public UUIDs). Returns online IDs of visible conversation peers. The foreground lease lasts 35 seconds per signed-in session and respects both activity settings.|
|GET /me/realtime|Authenticated user UUID, public socket key, port and presence preference. Authorize each channel through POST /broadcasting/auth|
|POST /auth/{provider}/nonce|google or apple. Send returned nonce through provider and return the identical claim within five minutes|
|POST /auth/{provider}|Send nonce and identity_token. First registration also requires name, username and accepted=true. Matching email alone cannot link an account|
|POST /auth/{provider}/link|Bearer token plus nonce and identity_token. Returns 204|
|POST /auth/logout|Revokes current bearer token|
|GET, PATCH /me|Bearer required. Update name, username, bio, location or avatar_id. Avatar URL expires in five minutes|
|DELETE /me|Bearer, password and confirm=true. Soft deletion only. Provider-only users need a password reset first|
|GET, PATCH /me/preferences|Bearer required. See inventory for six switches. Values persist. Push requires provisioned devices. Email updates require downstream mail delivery|
|POST /media|Bearer multipart purpose=avatar and file, JPEG/PNG/WebP up to 5 MiB and 4096 pixels per side. Returns owned media ID for PATCH /me|

Expect 401 for invalid credentials on protected routes, 422 for invalid fields, 409 for linking conflicts, 429 on throttle and 503 for unconfigured providers. Check generated schemas against feature tests before generating client code. Other routes in the integration inventory are proposals.

## Social and delivery APIs

All IDs below are UUIDs. Send fresh client_id values for new posts, stories, reels, comments, shares and messages. Retain the same client_id when retrying the same creation. Never use array positions as content IDs.

|Paths|Contract|
|---|---|
|GET /users/{id}, /users/{id}/followers and /users/{id}/following|Public summary and visibility metadata. Connection lists require an allowed account|
|PUT or DELETE /users/{id}/follow or /block|Create or remove a directed relationship. A private follow starts pending. Blocking clears follows in both directions|
|GET /me/blocks and /me/follow-requests|Paged accounts. PUT or DELETE /me/follow-requests/{id} accepts or rejects an incoming request|
|POST /media|Multipart image purpose avatar, post, cover, story or chat. Validated chat uploads retain the original bytes and may include metadata. DELETE /media/{id} queues removal of unattached owned files|
|POST /media/reel-parts|Authenticated fallback after HTTP 413. Send JSON with upload UUID, byte offset, total size and base64 chunk. Each chunk contains 737280 bytes except the final one. The server returns the next offset or a 202 media ID. One unfinished upload per account. Conflicting parts return 409.|
|POST /media/videos|Multipart MP4, M4V or MOV. For reel, upload up to 512 MiB. The worker keeps the first 100 seconds and generates a thumbnail. For story_video, upload up to 150 MiB. Returns 202. GET /media/{id} returns owner-only pending, failed, rejected or ready state. Only ready media can be published|
|GET /feed, /users/{id}/posts, /me/posts, /me/bookmarks, /me/reposts|Post pages. Feed filter is for-you or following. Use the cursor from the last page|
|POST /posts or /reels|Caption, place, audience and client_id. Post accepts ordered media_ids and photo_ratio. Reel requires video_id, with optional cover_id and audio_title|
|GET, PATCH, DELETE /posts/{id} or /reels/{id}|Visible detail, owner edit or soft delete. GET /reels lists playable clips. GET /me/reels and GET /users/{id}/reels list visible profile clips. POST /posts/{id}/views counts each signed-in reader once, excluding the author. POST /reels/{id}/views takes watched_ms. GET /me/bookmarks/reels and /me/reposts/reels return separate clip pages|
|Under /posts/{id} and /reels/{id}|GET likes. PUT or DELETE like, bookmark, repost and interest. Interest takes value more or less. POST shares takes client_id. GET or POST comments with body, client_id and optional parent_id|
|/comments/{id} or /reel-comments/{id}|PATCH body, DELETE own comment, PUT or DELETE /like|
|POST /reports|target_type user, post, reel or story, target_id and optional reason|
|GET /stories, /users/{id}/stories and /stories/{id}|Visible active items. POST /stories requires client_id and either a ready media_id or a nonblank text caption. Captions may be up to 160 characters. Place and audience are optional. Text stories return null image and video fields. DELETE owner item, PUT view, PUT or DELETE like, POST replies with body and client_id|
|GET or POST /conversations|Filter with q or resolve by peer_id. GET /conversations/unread returns total unread|
|Under /conversations/{id}|GET messages or messages/{id}. POST messages with client_id, body or attachment_id, optional post_id or reel_id and optional reply_to_id pointing to an existing message in the same conversation. The reply_to object contains id, mine and body. Deleting the original clears the link. DELETE messages/{id} removes an outgoing message for both participants. PUT read with message_id, PUT archive and POST typing with boolean typing|
|POST /broadcasting/auth|Bearer, socket_id and channel_name. Subscribe to private-conversations.{id}, private-users.{id} or presence-online.{conversation_id}. Use text and created_at from message.created when present. Otherwise fetch by ID. Remove the matching row on message.deleted. Other events are message.read, typing and notification.created (id, kind, target_type)|
|GET /notifications|Activity page and unread total exclude direct messages and private story replies. Those appear in Messages. A new post or Reel generates one published entry for the owner. Other users’ likes and comments notify the owner. Replies also notify the parent author, excluding self and duplicate recipients. Deleting the item removes its alerts. PUT /notifications/read-all or /notifications/{id}/read. DELETE /notifications/{id}|
|PUT /me/devices|Installation UUID id and expo_token. DELETE /me/devices/{id} removes a registration. Revoking the bound session also removes it|
|GET /search|q and topic. Four independent groups return items and next_cursor. Send users_cursor, posts_cursor, reels_cursor or tags_cursor|

A signed URL is a temporary capability. Never share it outside the intended audience. Media on soft-deleted content is retained pending cleanup. Notification preferences control Expo dispatch. Live delivery to a physical device has not been verified.

Post responses include viewer-specific owned, reported and interest fields. Interest is more, less or null. Saved Posts uses GET /me/bookmarks with the next_cursor from response metadata. Post detail uses GET /posts/{post} and GET /posts/{post}/comments. New comments and shares include client_id. Replies also include parent_id.
