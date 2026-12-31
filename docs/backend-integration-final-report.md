# Karaktar integration audit

The original [screen inventory](backend-integration-inventory.md) and [274 original source occurrences](frontend-controls.md) are preserved. The [current control appendix](frontend-controls-current.md) includes the handler text and file location for each site. The [HTTP test ledger](backend-route-coverage.md) maps each operation to a Laravel test. The [API reference](api-documentation.md) and [OpenAPI document](openapi.json) describe the contracts.

## Scope and evidence

- The second scan covers 30 screens and 323 primary control sites across the app and shared components. The additional 81 occurrences in the 404-site cross-reference include layout, forwarded handlers and lifecycle callbacks.
- 202 sites are intentionally client-side. They include navigation, local drafts, image preparation, dialogs and appearance. Network work triggered on arrival is assigned to the destination. Lists and reusable controls are counted at their source location. A shared control can have several consumers.
- 121 sites depend on the backend. All 121 have code paths to the API or realtime layer. 115 sites exercised, 4 tested with simulated OAuth popups and 1 tested by invoking its callback. One additional site for paginating profile reels awaits browser verification. A browser exercise means the site ran successfully in at least one relevant flow. Simulated and Callback indicate limited coverage. Review denotes a site without test evidence. These labels are manually reviewed against the browser scenarios. Running the scanner alone does not execute tests.
- The Laravel suite passed 41 tests with 529 assertions. Across all screens, 118 distinct HTTP method and route combinations had successful Laravel feature-test requests. These include reads on mount, shared operations and server callbacks. Route totals and UI control totals have different units. Neither measures deployment readiness.

## Screen and interaction matrix

Numbers refer to the current appendix. ID 37 was retired when the manual Reel cover step was removed. All paths use /api/v1. A slash between verbs means that the same resource supports both operations. The request layer uses the session token for authenticated work. Each screen below also uses the shared interactions that apply to it.

| Screen | Sites | Data and actions | Evidence |
|---|---|---|---|
| index | 117–118 | GET /me on startup, session restore, expired token, retry | entry |
| onboarding | 145–146 | Local onboarding, guest selection and navigation | entry covers first launch |
| (auth)/index | 3–12 | POST /auth/{provider}/start, provider callback, POST /auth/{provider}, optional new profile and consent | entry checks unconfigured providers. providers checks simulated success. IdentityTest uses simulated responses |
| (auth)/sign-in | 13–18 | POST /auth/login, verification or session | login |
| (auth)/sign-up | 19–28 | GET /users/availability and POST /auth/register | verify with signup |
| (auth)/forgot-password | 1–2 | POST /auth/forgot-password with email or verified phone lookup, email delivery | verify, RecoveryTest |
| (auth)/verify | 29–33 | POST /auth/verify, /auth/resend and /auth/reset-password | verify, test mail, automatic session on the sixth digit, backspace, resend and password confirmation |
| (tabs)/index | 61–92 | GET /feed with both filters, /stories, /reels, /conversations/unread, refresh, cursor, follows, post actions and inline comments | home, retry, stories |
| (tabs)/explore | 43–60 | GET /search with text, topic and independent cursors for people, posts, tags and Reels. Follow or cancel on suggestions and results | people, pages |
| (tabs)/create | 34–42 | POST /media or /media/videos, GET /media/{id}, DELETE detached /media/{id}, POST /posts or /reels with caption, audience, location and publication ID. FFmpeg generates the cover from the first frame | create, VideoTest |
| (tabs)/reels | 285–319 | GET /reels with cursor, playback and shared Reel actions | clips, VideoTest. Native gesture testing pending |
| reels/[id] | 285–319 | GET /reels/{id}, single-item player and shared Reel actions | reels, create |
| (tabs)/notifications | 93–98 | GET /notifications, PUT /notifications/{id}/read or /notifications/read-all, DELETE /notifications/{id}, follow, accept or decline, typed targets | activity, pages |
| (tabs)/profile | 99–115 | GET /me, /users/{id}, /me/posts, /me/reels, /me/bookmarks, /me/reposts and /reels suffix for saved and reposted clips. Connections and blocks below | profile, people, pages, clips |
| user/[id] | 230–245, 330–331 | GET /users/{id}, /users/{id}/posts, /users/{id}/reels, follow, block, report, connections, privacy and message navigation | people, detail, pages |
| profile/edit | 169–178 | GET /me, /users/availability, POST /media and PATCH /me | profile |
| post/[id] | 147–160 | GET /posts/{id}, /posts/{id}/likes, comments, replies and options | detail, saved, options, pages |
| post/image | 165, 324–327 | Reuses post details or requests GET /posts/{id}. Shared photo gestures support zoom, pan and vertical dismissal | saved and messages |
| saved | 179–180 | GET /me/bookmarks, pagination, refreshing on return | saved, options |
| stories/create | 224–229 | POST /media or /media/videos, GET /media/{id}, POST /stories and discard unused uploads | stories, including video and text |
| stories/[id] | 208–223 | GET /stories/{id}, PUT /view, PUT/DELETE /like, POST /replies, DELETE story. Uses Home sequence, signed media and expiry | stories, clips, StoryTest |
| messages/index | 139–144 | GET /search, /conversations with q and cursor, PUT /me/presence, long press for chat actions including PUT /conversations/{id}/archive | messages, pages, retry |
| post-comments | 337 | Shared post details, author profile, comments and composer in a modal | home |
| messages/[id] | 119–137, 324–329, 332–336 | GET /users/{id}, POST /conversations, GET/POST /conversations/{id}/messages, GET message by ID, linked reply preview and navigation, DELETE own message, PUT /read, POST /typing, POST /media for photos and linked content | messages, detail, pages, retry |
| settings | 181–207 | GET/PATCH /me/preferences, POST /auth/{provider}/link after provider flow, POST /auth/logout, DELETE /me with password and confirmation, device registration | settings, people, retry, providers. Live linking and push pending |
| privacy | 167–168 | GET/PATCH /me/preferences for account privacy, activity, mentions and message requests | privacy, PrivacyPreferencesTest |
| about | shared header | Local information and back navigation | settings link |
| help | shared header | Local questions and back navigation | settings link |
| terms | shared header | Local terms and back navigation | settings and signup links |
| +not-found | 116 | Local home link | source review |

## Shared controls and background work

- Sites 246–253, 262–266 and 271–281 cover comment likes, management, caption, options, repost and connection lists. GET and POST /posts/{id}/comments and /reels/{id}/comments include parent IDs for replies. PATCH and DELETE /comments/{id} or /reel-comments/{id} edit and remove owned comments. PUT and DELETE their /like subresources toggle likes.
- For posts and Reels, PUT and DELETE /{type}/{id}/like, /bookmark, /repost and /interest change viewer state. GET /likes lists visible accounts. POST /shares records a completed share. PATCH and DELETE /{type}/{id} are owner operations. POST /reports records reports. POST /reels/{id}/views records playback. Chrome uses a simulated share destination for clipboard assertions. Real shares contain application links.
- GET /users/{id}/followers and /following, GET /me/blocks and /me/follow-requests power paginated lists. PUT/DELETE /users/{id}/follow, /users/{id}/block and /me/follow-requests/{id} manage relationships. Private profiles and inaccessible posts are filtered server-side.
- Enter inserts a line break in chat, comments and story replies. Send buttons submit the draft. Retired handler IDs 75, 135, 220 and 312 remain reserved. The composer test uses simulated API responses for left and right padding, wrapping, pending sends, failures, retry IDs, typing the next message and resetting the input. Home inserts confirmed comments inline without requesting the post detail screen.
- Posts and reels show the location beneath the author. Tapping a reel caption opens the author, video, full caption and comments together. The comment icon opens the compact thread.
- Home renders captions above actions. Holding a chat message or caption copies its full text. Post previews and expanded descriptions support selection. The revisit test checks partial selection, full text copying with a simulated clipboard and the brief confirmation. Text-only posts use larger, bold body text. Like buttons stay still while one heart fades in and out over the content. The Home browser scenario checks text style, placement, animation and tab reuse after pagination. Reels checks the heart on video.
- During a session, the app keeps up to 80 recently used responses in memory for five minutes. Previously loaded lists stay visible during background checks. Writes invalidate affected groups. Drafts are kept in memory per conversation and reply context until sent, cleared or the session ends. Token changes clear snapshots and drafts. Live subscriptions and manual refresh still check for updates.
- Sites 322–323 open or dismiss an in-app alert. Sharing returns to Home during upload. Keep the app running until publication finishes. View opens the published item and Review returns to a failed draft. Live likes and comments link to Activity. System push requires an Expo project, platform credentials, a compatible native build and notification permission.
- Sites 254–261, 267–270, 282–284 and 320–321 include local location selection, crop gestures, auth fields, buttons and navigation. Media is uploaded only through the API. Server validation, FFmpeg and a database queue worker were exercised locally, including 100.000-second acceptance and automatic trimming of longer reels.
- GET /me/realtime and POST /broadcasting/auth authorize Reverb subscriptions. Private user channels carry notification.created. Private threads carry message.created, message.read and typing. Foreground sessions refresh PUT /me/presence across screens. Only visible direct peers with activity enabled are shown. The app plays one incoming sound per message event. Chrome exercised two sessions over loopback. Device registration uses PUT /me/devices and DELETE /me/devices/{id}. Session revocation also removes its registrations. ActivityTest simulates Expo delivery and invalid receipts.

## Outstanding verification

- Sites 3, 4, 186 and 187 cover Google and Apple sign-in and linking. Chrome verified the unavailable-provider response and session preservation. The providers scenario simulated the provider and exchange endpoints and exercised both Expo popup returns, authorization headers, sign-in and linking. Laravel tested token validation and linking with test keys. Successful live flows require registered provider credentials.
- Site 79 is Home pull-to-refresh. The Home scenario invoked the mounted refresh callback and verified successful feed, story, Reel and unread requests. The native gesture and status bar contrast still need an Android device or emulator.

The seeded social content files and local social mutations have been removed. Test-only users, generated clips, local storage, logged mail codes, simulated provider responses, and simulated Expo receipts are development fixtures. The local setup has no live SMTP or SMS delivery. Phone-based recovery looks up an eligible account and delivers by email. OAuth requires registered app identifiers and secrets. Never enable unrestricted audiences.

Android, iOS and web exports succeeded. Only Chrome ran the UI scenarios. No simulator or physical device verification has been completed. SecureStore, camera roll permissions, native gestures and share sheets, reconnect after extended suspension, native OAuth redirects, and actual push delivery require device checks. No production deployment was performed. Redis, S3, HTTPS/WSS, EAS and mail need staging credentials and live verification. Filament has an access gate, with no moderation workflow in the panel. Orphan retention and operations monitoring remain deployment work.

See [setup and verification](deployment.md) for reproduction. Source review and simulated delivery cannot establish the Phase 15 completion condition.
