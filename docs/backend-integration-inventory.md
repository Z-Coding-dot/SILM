# SILM integration inventory

Phase 1 source baseline, 29 screen files including the fallback. [Component trees, handler bodies and source locations](frontend-controls.md) are part of this inventory. Route names follow Expo file paths, retaining groups to disambiguate index routes. Three layouts and +html are infrastructure. See the verification ledger for current coverage.

## Reading the matrix

Mobile integration is **pending** unless recorded in the verification ledger below. Paths are proposed under /api/v1. Local cells require no request beyond the destination's own row. Apply these states to each row and shared action.

* G allows guest reads of visible public records only. A requires a Sanctum token and access to the resource. P is public authentication. L is local. All mutations outside P require A. Owner edits require server ownership. Never substitute a fixture if access fails.
* GET lists take cursor and return data plus next cursor. Show initial loading, render rows on success, show the indicated empty state for zero rows, keep old rows during refresh and offer retry on failure. Detail GET returns a resource, with loading, unavailable for missing, blocked or expired data, and retry for network failures.
* Forms start blank or hydrated, disable repeat submissions during save, keep drafts on error, show field errors for 422, cooldown on 429, retry offline and clear only on success. Uploads show progress and handle denial, cancellation and processing failure. PUT/DELETE toggles return current state and totals or 204, roll back on failure. On 401 clear invalid credentials, on 403 remove inaccessible actions. Local controls have immediate state without network loading or errors.
* Content resources include stable IDs, author summary, authorized media links, caption, place, timestamps, aggregate counts and viewer flags. User summaries carry handle, name, avatar, verification and relationship. Use stable IDs for keys, including comments. Client-generated request IDs deduplicate creations.

## Route matrix

|Screen and access|Local controls and outcomes|Pending API contracts and success or empty result|
|---|---|---|
|index G|Reduced motion splash, hydrate, eight-second retry, redirect by onboarding and guest flags|GET /me with stored token returns account or prompts login. No token uses local routing|
|onboarding L|Start records onboarding and opens auth, skip selects guest tabs|None|
|(auth)/index P|Open sign-in or registration, guest enters tabs. Provider buttons currently display notices|POST /auth/{google,apple} with identity token and nonce returns verified linked session or error, cancel stays here|
|(auth)/sign-in P|Back or auth landing, email, password visibility, forgot and registration links|POST /auth/login email and password minimum 8 returns user and token then tabs|
|(auth)/sign-up P|Back, name, strip leading @, email, password eye, consent toggle, terms, privacy, sign-in|GET /users/availability?username returns available. POST /auth/register name at least 2, username 3-20 ASCII alphanumeric dot underscore, email, password 8+ with letter and digit, accepted consent returns verification challenge|
|(auth)/forgot-password P|Back, nonempty phone or email, continue|POST /auth/forgot-password contact returns neutral challenge then verify. SMS needs provider|
|(auth)/verify P|Back, numeric input capped at six, submit, resend|POST /auth/resend challenge returns delivery status. POST /auth/verify challenge and code returns verified status then sign-in or scoped reset grant. Missing new password form needs POST /auth/reset-password grant and confirmed password|
|(tabs)/index G|Search and messages headers, own story and plus open composer, other bubbles open viewer, reel strip and see all, create, author, photo zoom, caption expansion, comments icon or count, focus, emoji menu and insert, detail link, empty Explore link|GET /feed?filter=for-you or following, /stories, /reels and A /conversations/unread return cards, grouped stories, previews and count. Pull refresh reloads. Following requires A. Empty suggests Explore. Follow, content actions, comments and options below. Undo hidden clears feedback|
|(tabs)/explore G|Type resets topic, clear, select Everyday life, Food & recipes, Art & craft, Places to visit, Community or Family, back to topics. Open reel, create, person via avatar or name, post tile in results or topic|GET /search?q&topic returns users, posts, reels and tags matching names, handles, captions, places and hashtags. Empty query suggests people and content, no matches shows empty results. Both people sections use follow|
|(tabs)/create A|Photo or video mode, caption, library permission, crop pan pinch minus plus reset remove, video select/remove clears cover, cover picker, location sheet, Everyone or Followers for posts. Header and bottom publish share busy guard|Upload then POST /posts caption or media IDs, ratio, place, audience returns post then Home. POST /reels video and selected cover IDs, caption up to 500 and place returns processing ID then ready detail. Require actual duration at most 100 seconds. No fallback caption|
|(tabs)/reels G|Reel player below, header Explore, empty returns Home|GET /reels returns paged clips and viewer state. All reel actions below|
|reels/[id] G|Same player, back, return on last dismissal|GET /reels/{id} and /reels?after=id start at requested clip. Unavailable exits safely. Verify all player actions separately|
|(tabs)/notifications A|Open post, story or profile by typed target. Follow stops row propagation|GET /notifications returns actor, kind, target, read time and unread count or no activity. PUT /notifications/{id}/read or /notifications/read-all returns remaining count. Follow below. Remove p1 fallback|
|(tabs)/profile A|Both settings icons, edit, Posts Saved Reposts tabs, post and reel tiles, empty create|GET /me returns profile and counts. GET /me/{posts,bookmarks,reposts} returns own posts, saved posts or mixed reposts. Show per-tab empty|
|user/[id] G|Back, both message shortcuts, more opens settings, post tiles|GET /users/{id} and /users/{id}/posts return public summary, counts and allowed posts or private/empty. Follow below|
|profile/edit A|Back, photo icon and change text launch picker, edit name handle bio, Done or Save|GET /me and availability as above. Upload then PATCH /me name 2-40, username as registration, bio up to 150, avatar ID returns refreshed user then back|
|post/[id] G|Back, author, image, caption, menu, reply prefill and focus, emoji toggle and insertion, send, return after delete|GET /posts/{id}, comments and options below. Empty comments invite first response. Replace fabricated reply author|
|post/image L|Close, pinch, pan, double tap, gallery swipe with supplied images|Use already authorized media, unavailable image on failed load|
|saved A|Back and post tile|GET /me/bookmarks?type=post returns saved cards or empty library|
|stories/create A|Back, select or change library photo, caption, share|Upload then POST /stories media ID and caption up to 160 returns story then tabs. Require photo in existing UI|
|stories/[id] G|Author sequence, progress auto advance, tap previous/next, swipe and close, open/cancel reply, keyboard or send|GET /users/{id}/stories returns unexpired items or exit. PUT /stories/{story}/view on display, PUT or DELETE like, POST /stories/{story}/replies text returns linked DM. Skip expired items|
|messages/index A|Back, search, avatar strip and thread rows open peer|GET /conversations?q returns participants, last text or attachment, unread and activity or empty matches|
|messages/[id] A|Back, both peer links, context dismiss, reel preview and message reel open detail, photo picker, photo modal open/close, draft, keyboard or send|POST /conversations peer ID resolves allowed thread. GET /conversations/{c}/messages returns history or new thread. POST same path text up to 1000 or attachment ID, optional post or reel reference returns message. PUT /conversations/{c}/read last message ID returns receipt. Participant events below|
|settings A|Edit, privacy, saved, password recovery, appearance sheet system/light/dark or cancel, English notice, about/help/terms/privacy, sign out sheet confirm/cancel|GET and PATCH /me/preferences pushNotifications and emailUpdates booleans return settings. Register device below. POST /auth/logout revokes current token then sign-in|
|privacy G|Back, policy accessible at signup, disable personal switches for guests|A GET and PATCH /me/preferences privateAccount, showActivity, allowMentions, messageRequests booleans return enforced settings|
|about L|Back and static information|None|
|help L|Back and static questions and answers|None|
|terms L|Back and static terms|None|
|+not-found L|Home link|None|

## Shared interaction matrix

|Consumers|Local behavior|Pending backend behavior|
|---|---|---|
|Root, auth and tab layouts|Theme, system bars, web document, gestures, safe area, animation, haptics, tab press Home/Reels/Create/Activity/Profile, scroll hide/show. Explore hidden. Header back with fallback, AuthFrame fields and PrimaryButton feedback|Guard direct links and restore session as index|
|Home, Explore, Activity, user, both players|Follow state display|PUT or DELETE /users/{id}/follow returns pending for private or following and counts. Reject self and blocked|
|Home and both players|Like, bookmark, animated repost, native share or cancel|For T = posts or reels, PUT or DELETE /T/{id}/{like,bookmark,repost}. POST /T/{id}/shares after successful share returns count. Share authorized deep link, never private file URL|
|Home, detail and both players|PostOptions open, backdrop, close, cancel, profile or self, save/remove and share above. Edit draft, confirm delete, private reply opens peer with content context, interested/undo, not interested, confirm report|Owner PATCH /T/{id} caption returns updated content or DELETE returns 204. Others PUT /T/{id}/interest value more or less, DELETE clears. POST /reports type and ID returns receipt. Distinguish reel deletion from dismissal|
|Home, detail, both players|Latest three inline or full list, reel sheet open/backdrop/close, draft, submit, CommentHeart where rendered|GET /T/{id}/comments returns authors, text, parent and likes. POST same path nonblank text and optional parent returns comment and count. Detail limits 300. PUT or DELETE /comments/{id}/like|
|Both players|Vertical paging, tap pause/play, retry playback, mute, hold left rewind 10s or right 2x, release restores, double tap like, creator avatar/name, description expand/collapse, private DM with reel, options and comments above|POST /reels/{id}/views playback ID and watched duration returns engagement. Authorize all content references|
|Create, story, profile, chat|Permission, local file preview, preparation, WebP conversion and optional video compression. LocationPicker open/close, clear, city up to 80, country filter, city alone or with country|POST /media multipart file and purpose returns owned ID and status. GET /media/{id} returns ready variants or failure. Validate actual bytes, type, duration and ownership|
|Messages and Activity|Reconnect and merge by ID, handle push navigation|Private conversation channel message.created, message.read, typing and authorized presence. Private user channel notification.created and unread changes. PUT /me/devices installation ID and Expo token returns registration, DELETE on logout. Respect permissions and remove invalid tokens|

## Baseline gaps

Zustand useSocialStore persists via AsyncStorage, merging seeded feed, reels, stories and preferences. src/data supplies currentUser, communityUsers and initial content. Notifications, chat, counts, comments, ownership sentinel you, follow lists, reports and authentication flags are local. Verification accepts arbitrary six digits. Refresh cannot fetch server changes. No central HTTP, secure token, socket or push layer was found. Keep theme, onboarding, unsent drafts, crop, country catalog, localization, animations and zoom local. Never migrate preview identity or content as real records.

Additional specification work without dedicated controls includes account deletion, account linking, block lists, follow approval, follower lists, multi-image publishing, liker lists, comment management, video stories and owner deletion, generated thumbnails, saved reels, receipt and typing UI, moderation and administration. Test each consumer independently before changing status.

## Backend checkpoint

Server routes and verification evidence are tracked in [API documentation](api-documentation.md) and backend/tests/Feature. Email sessions, verification and recovery, identity exchanges, current profile, avatar upload, settings and soft account deletion have server implementations. The pending status above measures mobile integration. A local Reverb private channel was tested with Node. Live provider, real mail delivery, object storage, Redis, push, Android and iOS verification remain pending. No final integration audit has been claimed.

## Verification ledger

|Scope|Server evidence|Mobile status|
|---|---|---|
|Entry index and web document|GET /me with bearer, 401 clears invalid session. Expo HTML now includes server document resources|Chrome passed. Native SecureStore untested|
|Email sign-in, signup, verification, recovery and reset|Sanctum and email challenges|Chrome passed with local test mail. No SMS or live identity provider verification|
|Privacy|GET and PATCH /me/preferences, PrivacyPreferencesTest|Chrome passed four switches, guest restrictions, rollback, retry, reload and Back|
|Settings|GET and PATCH /me/preferences, POST /auth/logout, PUT /me/devices|Chrome passed preference switches, appearance, language dialog, links and logout including retry. Destinations tracked separately. Native push untested|
|Edit profile|GET and PATCH /me, username availability, POST /media|Chrome passed load retry, discard, validation, both picker triggers, both saves, retry without duplicate upload and signed WebP retrieval using local disk|
|Profiles, follows, requests, blocks|PeopleTest, ProfileTest, VisibilityTest, AvatarTest|Pending|
|Saved posts|GET /me/bookmarks, PostTest|Chrome passed empty, failure, retry, second page, open, refresh after removal and Back|
|Post detail and options|PostTest, GET/PATCH/DELETE /posts/{post}, bookmark, shares, interest, reports, comments and comment likes|Chrome passed text post display, caption edit, delete, save/remove, share tracking with simulated clipboard, all interest choices, report, emoji, comment, reply, like and unlike. Profile and private reply destinations, native sharing and guest paths remain unverified|
|Post photo viewer|GET /posts/{post} from post detail|Chrome passed opening a two-image post, failed request, retry, close and return. Signed URLs stay out of navigation parameters on this path. Native pinch and swipe unverified|
|Home feed|GET /feed, PostTest|Partial. Chrome tested retry, pagination, follow, Following filter, like, bookmark, repost, undo, comment and detail navigation. Requests to GET /stories, /reels and /conversations/unread verified. Populated media playback, unread state, remaining controls and physical phones pending|
|Local development database|PostgreSQL silm on 5432|53 tables verified. Registration, code verification, login, authenticated profile and logout tested with a disposable account. QA remains separate|
|Profile, Explore and Messages|GET /users/{id}, /me/posts, /me/bookmarks, /me/reposts, /search|Partial. Profile statistics and people suggestions use API data. Social interactions and thread integration incomplete|
|Story creator and viewer|StoryTest, POST /media, /stories, /stories/{id}/replies, PUT /stories/{id}/view, PUT/DELETE /stories/{id}/like, DELETE /stories/{id}|Chrome passed cancel, validation, pick and replace, retry, Home refresh, direct view, like, unlike, linked reply, unread count and deletion. Native gestures and video playback pending|
|Create post or Reel|POST /media, /media/videos, /posts, /reels and GET /media/{id}|Chrome passed text, two cropped images, location, audience, retry and video publication with cover. Native media picker pending|
|Reel processing, publication and actions|VideoTest invokes FFmpeg with 100.000 and 100.040 second sources. Storage simulated. Separate database worker test processes an actual queued clip|Pending|
|Threads, photo messages, history, typing, receipts, unread, archive|MessagingTest. ReverbTest verifies authorized delivery and outsider rejection on loopback|Pending|
|Activity, notification preferences and Expo tokens|ActivityTest with fake Expo responses|Pending|
|Explore users, posts, reels, tags and six topic filters|SearchTest covers account matches, topic filters, tags and privacy|Pending|

For entry, local hydration and splash animation run before navigation. A missing credential takes the guest, welcome or onboarding path. A stored credential requires GET /me. A successful response updates the account fields. Failed connectivity keeps the token and displays Try again. Invalid credentials remove the token. The test covers web storage only. The generated callback appendix is the baseline before code changes.
