# Karaktar backend

Laravel 13 runs as one PHP application. Expo uses a shared bearer client for authentication, social content, messaging, search and preferences. The implemented HTTP boundary is in routes/api.php. Account and challenge controllers delegate validation to Form Requests and challenges to AccountCodes. IdentityVerifier checks signed provider tokens against provider-specific keys and allowed audiences. Sanctum authenticates bearer tokens. AccountResource filters the private self profile. Use a separate public resource for other users.

Content::visibleTo filters deleted owners, blocked pairs in both directions, private accounts, followers-only items and expired stories. ContentPolicy uses that query for reads and edits. ConversationPolicy requires membership. Every future list, search, media request and channel must apply the relevant scope or policy before serialization. Policies alone do not secure new routes.

PostgreSQL stores records and object references. S3 stores private media and generated variants. Redis backs rate limits, provider nonce consumption, JWKS caching and queues. Filament access requires an active verified administrator. No administrative moderation resources have shipped. Private conversation channels have loopback test coverage.

## Work outstanding

Verify provider linking, Redis workers, mail, S3 and Reverb in staging before production.

## Social implementation checkpoint

Routes split into people, posts, reels, stories, messages and activity files under routes/. HTTP policies and scoped queries enforce visibility. PostgreSQL stores directed follows, private requests, blocks and content associations. Reusable interaction controllers serve both posts and reels. All published references must belong to the creator and have the expected purpose.

Video uploads enter a private incoming prefix. ProcessVideo downloads a private temporary copy, checks the container and stream durations with ffprobe, runs FFmpeg and probes the result again. Only ready video can be published. Avatar and photo submissions are decoded and re-encoded to WebP. RemoveMedia accepts only detached, owned objects. Retention and orphan sweeping remain pending.

ConversationPolicy requires active membership and mutual visibility. ThreadEvent broadcasts on private channels after commit. Clients retrieve message bodies through authenticated REST. Activity writes the inbox record and sends a separate private event. ExpoDelivery checks preferences at execution, schedules a receipt check and guards token replacement before invalidating a device. Search uses PostgreSQL text search and literal ILIKE filters for the mobile topic vocabulary.

Outstanding work includes real object storage and Redis worker tests, mail and provider credentials, push delivery on devices, extended disconnect testing, administrative moderation, security review, physical device testing and deployment. These notes supersede the initial scaffold status above.

The app reads its Reverb public key through /me/realtime. Channel authorization uses the same Sanctum session as HTTP. Conversation and activity events identify records to fetch under current authorization. A separate presence subscription respects showActivity. SecureStore holds the token on native devices and sessionStorage holds the browser QA token. Persisted Zustand data is limited to onboarding and appearance. Media lists are held in memory.

BrowserIdentity starts the provider flow, ties a one-use ticket to a client proof and sends the authorization code to a fixed provider endpoint. The exchange uses IdentityVerifier before creating a session or linking an identity to the current account. A matching email alone cannot grant access.

