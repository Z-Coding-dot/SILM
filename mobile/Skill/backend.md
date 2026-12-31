# Karaktar — Complete Backend Development & Frontend Integration

You are responsible for implementing and integrating the complete production-ready backend for the existing Karaktar React Native application.

This is not a new application. The frontend already exists and may have received additional features, screens, components, or interactions since its initial development. Your first responsibility is to inspect the current project and understand its actual structure before making architectural decisions.00000000000000000000

**The most important requirement: Do not miss a single existing frontend feature, screen, component, button, input, menu, action, or interaction that requires backend integration.**

Do not assume the frontend structure is unchanged. Discover everything from the current codebase.

---

# PHASE 1 — Complete Frontend Audit (Mandatory)

Before writing backend code, inspect the entire existing frontend.

Do not start by connecting the Home screen or implementing authentication. First understand the complete application.

### 1. Inspect the project

Review:

- All application routes and screens.
- All reusable components.
- All modals, bottom sheets, dialogs, and dropdowns.
- All navigation headers and bottom navigation.
- All forms, input fields, validation rules, and submission actions.
- All buttons, icons, menus, and interactive elements.
- All API-related code and existing service abstractions.
- All mock data, fake users, local arrays, and simulated operations.
- All Zustand stores, Context providers, hooks, and local state.
- All media upload, image picker, and video picker functionality.
- All settings and preferences.
- Any features recently added that are not included in the original project requirements.

Read the actual implementation. Do not rely only on filenames or previous documentation.

### 2. Create a complete integration inventory

Create a document named:

`docs/backend-integration-inventory.md`

For every screen, document:

- Screen name and route.
- Components used by that screen.
- Every interactive element.
- What happens when each element is used.
- Whether it requires a backend endpoint.
- Required request parameters and expected response.
- Loading, success, empty, and error states.
- Authentication or authorization requirements.
- Whether the functionality should remain entirely client-side.

Include all discovered features, even those not mentioned in this prompt.

### 3. Build a frontend-to-backend integration matrix

For example:

| Frontend feature | Backend requirement | Status |
|---|---|---|
| Login | Authentication API | Pending |
| Profile editing | Profile update API | Pending |
| Follow button | Follow/unfollow API | Pending |
| Post likes | Like/unlike API | Pending |
| Comments | Comment CRUD API | Pending |
| Story creation | Media upload + story API | Pending |
| Reels | Video upload + Reel API | Pending |
| Messages | Conversations + real-time messaging | Pending |
| Notifications | Notification API | Pending |
| Search | Search API | Pending |

This is only an example. Expand the matrix to cover every feature discovered in the actual frontend.

**Do not proceed until the audit and inventory are complete.**

---

# PHASE 2 — Backend Architecture and Setup

### Technology stack

Use the following architecture:

| Layer | Technology |
|---|---|
| Backend | Latest stable Laravel |
| Language | PHP |
| Database | PostgreSQL |
| Authentication | Laravel Sanctum |
| Real-time communication | Laravel Reverb |
| Cache and queues | Redis |
| Media storage | S3-compatible object storage |
| API documentation | OpenAPI / Swagger |
| Admin panel | Filament |
| Mobile frontend | Existing React Native + Expo application |

Use compatible, maintained versions of all dependencies.

### Backend requirements

1. Build a modular Laravel monolith.
2. Use RESTful APIs with versioning: `/api/v1/`.
3. Use Laravel migrations for all database structures.
4. Use Eloquent models and relationships.
5. Use Form Requests for validation.
6. Use API Resources for consistent responses.
7. Use policies and authorization checks.
8. Keep controllers focused and avoid enormous controller classes.
9. Separate business logic into appropriate services or actions.
10. Use environment variables for all credentials and secrets.
11. Configure CORS and secure API access.
12. Generate and maintain API documentation.

Use PostgreSQL-specific capabilities where appropriate. Do not introduce MySQL dependencies or assume MySQL-specific SQL behavior.

---

# PHASE 3 — Database Design

Design the database after completing the frontend audit.

Identify all required entities and relationships. The following are expected starting points, not a restriction on adding tables when the actual frontend requires them.

### Core tables

- users
- user_profiles
- user_settings
- user_devices
- follows
- blocks
- reports

### Social content

- posts
- post_media
- post_likes
- post_comments
- comment_likes
- post_bookmarks
- hashtags
- post_hashtags

### Stories

- stories
- story_media
- story_views
- story_likes
- story_replies

### Reels

- reels
- reel_media
- reel_likes
- reel_comments
- reel_bookmarks
- reel_views

### Messaging

- conversations
- conversation_participants
- messages
- message_attachments
- message_reads

### Notifications

- notifications
- notification_preferences
- user_devices

### Additional tables

Add any other tables required by the discovered frontend features, including moderation, reports, saved content, verification, and administrative functionality when applicable.

Important database rules:

- Use appropriate foreign keys and indexes.
- Define unique constraints where necessary.
- Use database transactions for operations involving multiple related records.
- Use soft deletes where appropriate.
- Use timestamps consistently.
- Use UUIDs or ULIDs where appropriate for externally exposed identifiers.
- Avoid storing redundant data without a clear reason.
- Define appropriate cascade and deletion behavior.
- Handle privacy and visibility rules at the database/query and authorization levels.

Create an ER diagram or database relationship document in `docs/`.

---

# PHASE 4 — Authentication and User Management

Implement real authentication.

Required functionality:

- Account registration.
- Login.
- Logout.
- Access token management.
- Password hashing.
- Forgot password.
- Password reset.
- Email verification where supported.
- Authenticated user profile retrieval.
- Profile editing.
- Profile picture upload.
- Username availability and uniqueness.
- Account deletion.
- Account privacy settings.
- Google sign-in.
- Apple sign-in.

For Google and Apple, implement proper server-side token verification and account linking. Do not pretend OAuth succeeded using mock responses.

Use Sanctum appropriately for mobile token authentication.

Never trust user IDs, roles, ownership, or permissions supplied by the client without server-side verification.

---

# PHASE 5 — Complete Social Features

Implement every social feature found during the audit.

### Profiles

- View profiles.
- Edit profile.
- Upload or change avatar.
- Update biography and profile information.
- Follow and unfollow users.
- Followers and following lists.
- Follow requests if private accounts are supported.
- Block and unblock users.
- Profile privacy and visibility.

### Posts

- Create posts.
- Edit posts where supported.
- Delete posts.
- Upload multiple images.
- Retrieve feed.
- Like and unlike.
- Comment and reply.
- Edit and delete comments where supported.
- Like comments.
- Bookmark and remove bookmarks.
- Share posts.
- View post details.
- Retrieve post likes and comments.
- Handle post visibility and permissions.

### Stories

- Create stories.
- Upload story media.
- Retrieve stories from followed users.
- Retrieve a user's stories.
- Track story views.
- Like stories.
- Reply to stories.
- Delete stories.
- Enforce story expiration.
- Handle story visibility and privacy.

### Reels

- Upload videos.
- Create and edit Reel metadata.
- Generate and store thumbnails.
- Retrieve Reels.
- Like and unlike.
- Comment and reply.
- Bookmark.
- Share.
- Follow creators.
- Track views and engagement.
- Support pagination and feed retrieval.

**Important:** Karaktar Reels have a maximum duration of exactly 100 seconds.

Validate the duration on the backend. Do not trust the frontend's validation alone. Reject videos exceeding 100 seconds.

Plan for video processing, thumbnail generation, and transcoding through background jobs. Do not perform expensive video processing inside normal API requests.

---

# PHASE 6 — Messaging and Real-Time Features

Implement complete messaging functionality.

Required functionality:

- Create conversations.
- Retrieve conversations.
- Retrieve message history.
- Send messages.
- Receive messages in real time.
- Send image and file attachments where supported.
- Edit or delete messages if the frontend supports it.
- Read receipts.
- Unread message counts.
- Conversation deletion or archiving where supported.
- Typing indicators.
- Online/offline presence where supported.

Use Laravel Reverb for real-time communication.

Use authenticated private channels and authorize every conversation participant before allowing access.

REST APIs should handle message history and conversation management. Reverb should handle real-time delivery and events.

Do not use continuous polling as a replacement for real-time messaging.

---

# PHASE 7 — Notifications

Implement the complete notification system.

- Follow notifications.
- Like notifications.
- Comment notifications.
- Reply notifications.
- Story interactions.
- Reel interactions.
- Message notifications.
- Read/unread status.
- Mark as read.
- Mark all as read.
- Delete notifications where supported.
- Notification preferences.
- Pagination.

Integrate Expo push notifications where required.

Register device push tokens securely and associate them with authenticated users. Handle token updates and invalid or expired tokens.

Do not assume that receiving a real-time notification and receiving a push notification are the same thing.

---

# PHASE 8 — Search and Discovery

Inspect the existing Explore screen and implement all its actual functionality.

Expected capabilities include:

- Search users.
- Search posts.
- Search hashtags.
- Search Reels.
- Trending content if the frontend supports it.
- Suggested accounts if the frontend supports them.
- Recent searches if implemented.
- Pagination.
- Search filters and categories where present.

Use PostgreSQL search capabilities initially. Keep the architecture extensible if a dedicated search engine becomes necessary later.

Do not return hardcoded or fake search results in production.

---

# PHASE 9 — Media Management

Implement a centralized media management system.

Media includes:

- Profile pictures.
- Post images.
- Story images and videos.
- Reel videos.
- Chat attachments.
- Other media discovered in the frontend.

Requirements:

1. Store media in S3-compatible object storage, not directly in PostgreSQL.
2. Store file metadata and storage references in PostgreSQL.
3. Validate MIME types, extensions, file sizes, and media duration.
4. Generate thumbnails where appropriate.
5. Use background jobs for expensive processing.
6. Support secure upload and deletion.
7. Prevent unauthorized access to private media.
8. Use signed URLs or appropriate access controls when necessary.
9. Avoid loading large original files unnecessarily.
10. Support efficient image and video delivery.

Do not expose storage credentials in the mobile application.

---

# PHASE 10 — Frontend Integration: Strict Page-by-Page Workflow

This is the most important implementation phase.

**Do not integrate only the obvious buttons. Do not connect one component and leave the rest of its screen using mock data. Do not jump between screens while leaving unfinished integrations behind.**

Follow this exact workflow:

### Step 1: Select one screen

Choose one screen from the completed integration inventory.

### Step 2: Inspect the entire screen

Inspect its complete component tree, including:

- Parent components.
- Child components.
- Reusable components.
- Nested modals.
- Bottom sheets.
- Forms.
- Input fields.
- Buttons.
- Menus.
- Icons with actions.
- Loading indicators.
- Empty states.
- Error states.
- Navigation actions.

Inspect all interactions, not just visible primary buttons.

### Step 3: Map every interaction

For every interactive element, determine whether it requires:

- A GET request.
- A POST request.
- A PUT/PATCH request.
- A DELETE request.
- A WebSocket event.
- A push notification.
- A local-only operation.

Document its endpoint, request data, response, validation, permissions, and error behavior.

### Step 4: Implement the backend functionality

Ensure the required backend endpoint and business logic exist before connecting the UI.

### Step 5: Connect the complete screen

Connect every relevant component and interaction on that screen.

Replace mock data and fake actions with actual API integration.

Implement:

- Loading states.
- Empty states.
- Error states.
- Success feedback.
- Authentication handling.
- Authorization handling.
- Data refresh.
- Pagination or infinite scrolling where applicable.
- Optimistic updates where appropriate.
- Rollback when an optimistic operation fails.

### Step 6: Test the entire screen

Test every button, input, menu, modal, and interaction.

Verify the actual result against the backend and database.

A screen is not complete merely because its main API request works.

### Step 7: Mark the screen complete

Update `docs/backend-integration-inventory.md` and the integration matrix.

Only after the entire screen is integrated and tested should you move to the next screen.

### Step 8: Repeat

Continue this process until every screen in the inventory is completed.

Do not skip screens because they look similar. Do not assume that reusable components are integrated simply because one screen uses them.

When a shared component is integrated, verify every screen that uses it.

### Required completion rule

A screen cannot be marked complete if any backend-dependent interaction on that screen still uses:

- Mock data.
- Hardcoded responses.
- Fake API calls.
- Simulated authentication.
- Local-only likes or comments.
- Placeholder submission handlers.
- Nonfunctional buttons.
- Temporary static content pretending to be dynamic data.

Local-only features such as theme selection, image zoom, navigation, and temporary unsent drafts may remain client-side when appropriate. Document these exceptions explicitly.

---

# PHASE 11 — Frontend API Architecture

Create a centralized API architecture in the React Native project.

Requirements:

- Centralized API client.
- Environment-based API URL.
- Authentication token management.
- Secure token storage.
- Request and response handling.
- Consistent error handling.
- Token expiration handling.
- Automatic logout when authentication becomes invalid.
- Typed request and response models.
- Service modules organized by feature.
- Reusable API hooks where appropriate.
- Pagination support.
- Upload progress where appropriate.

Keep API logic outside presentation components.

Suggested organization, adapted to the actual project:

`mobile/src/services/api/`

- client.ts
- auth.api.ts
- users.api.ts
- posts.api.ts
- stories.api.ts
- reels.api.ts
- messages.api.ts
- notifications.api.ts
- search.api.ts
- media.api.ts

Use the existing project structure if it already has a better organization. Do not duplicate API clients or create competing state-management systems.

---

# PHASE 12 — Security and Validation

Security is mandatory.

Implement:

- Server-side validation for every request.
- Authentication and authorization policies.
- Rate limiting for sensitive endpoints.
- Secure password hashing.
- Protection against mass assignment.
- Ownership verification.
- File upload validation.
- Secure media access.
- Input sanitization where appropriate.
- CORS configuration.
- Safe error responses.
- Secret management through environment variables.
- Protection against spam and abusive interactions.
- Account and content reporting mechanisms if supported by the frontend.

Never trust the mobile application to enforce security rules.

Never expose sensitive user information or internal server errors through API responses.

---

# PHASE 13 — Testing and Quality Assurance

Testing must cover the backend and the integrated frontend.

### Backend testing

Write tests for:

- Authentication.
- Registration and login.
- Authorization.
- Profile updates.
- Follow/unfollow.
- Posts.
- Likes.
- Comments.
- Stories.
- Reels.
- Media uploads.
- Messaging.
- Notifications.
- Search.
- Settings.
- Privacy rules.
- Validation failures.
- Unauthorized access.

### Frontend integration testing

Verify:

- Every screen retrieves real backend data.
- Every backend-dependent button performs its intended operation.
- Forms submit correctly.
- Invalid input displays useful errors.
- Loading states work.
- Empty states work.
- Network failures are handled.
- Duplicate requests do not create duplicate records.
- UI updates reflect backend changes.
- Authentication persists correctly.
- Logout clears authenticated state.
- Realtime messaging works.
- Push notifications are registered and handled correctly.

Test on Android and iOS where possible.

Do not claim physical-device testing if only an emulator or simulator was used. Clearly report what was actually tested.

---

# PHASE 14 — Documentation and Deployment

Create and maintain:

- `README.md`
- `docs/backend-architecture.md`
- `docs/database-schema.md`
- `docs/backend-integration-inventory.md`
- `docs/api-documentation.md`
- `docs/deployment.md`
- `.env.example`

Document:

- Backend setup.
- PostgreSQL setup.
- Redis setup.
- Reverb configuration.
- Storage configuration.
- Database migrations.
- Queue workers.
- Environment variables.
- Mobile API configuration.
- Development commands.
- Production deployment.

Never commit real credentials or secrets.

---

# PHASE 15 — Final Exhaustive Audit

After integration, perform another complete frontend audit.

Compare the actual application against the original inventory.

Check every screen and every interactive element again.

Create:

`docs/backend-integration-final-report.md`

The report must include:

1. Every discovered screen.
2. Every backend-dependent interaction.
3. Its connected API endpoint or real-time event.
4. Whether it has been tested.
5. Any remaining mock functionality.
6. Any unfinished or blocked feature.
7. Any known limitations.
8. Android and iOS testing status.
9. Backend deployment status.

Provide a final count of:

- Total screens discovered.
- Total interactive elements audited.
- Total backend integrations required.
- Total successfully implemented.
- Total tested.
- Total remaining.
- Total intentionally client-side.

**The backend integration is not complete until every backend-dependent item discovered in the frontend inventory has been implemented, connected, and verified.**

Do not silently skip features. If something cannot be implemented, explain exactly why and document it as incomplete.

---

# FINAL DEVELOPMENT RULES

- Preserve the existing Karaktar visual design and user experience.
- Do not rebuild the frontend unnecessarily.
- Do not remove existing functionality to make integration easier.
- Do not introduce fake production data.
- Do not leave buttons that look functional but do nothing.
- Do not leave mock authentication in place after real authentication is implemented.
- Do not assume the original feature list represents the entire application.
- Inspect the actual source code before implementation.
- Complete one screen fully before moving to the next.
- Keep documentation updated throughout development.
- Prioritize security, maintainability, performance, and correctness.

**Start with Phase 1. Inspect the entire current frontend and produce the integration inventory before implementing the backend.**