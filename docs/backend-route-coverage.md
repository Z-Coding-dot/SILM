# Route coverage

118 of 118 API operations returned 2xx or 3xx in the Laravel test run. Counts use a method and route template, excluding HEAD and the unused GET alias for broadcast authorization. The provider parameter is shared by Google and Apple. Each test name points to backend/tests/Feature. A successful response does not establish full branch coverage, mobile interaction or live delivery.

| Operation | Successful request in test | Other HTTP statuses |
|---|---|---|
| `POST api/v1/auth/forgot-password` | `AccountTest::test_reset_grant_is_single_use_and_revokes_tokens`, `RecoveryTest::test_recovery_phone_requires_both_verified_contacts` |  |
| `POST api/v1/auth/login` | `AccountTest::test_registration_verification_session_and_logout` |  |
| `POST api/v1/auth/logout` | `AccountTest::test_registration_verification_session_and_logout`, `ActivityTest::test_logout_removes_only_the_current_device_registration` |  |
| `POST api/v1/auth/register` | `AccountTest::test_registration_verification_session_and_logout` | 422 |
| `POST api/v1/auth/resend` | `RecoveryTest::test_recovery_phone_requires_both_verified_contacts` |  |
| `POST api/v1/auth/reset-password` | `AccountTest::test_reset_grant_is_single_use_and_revokes_tokens` | 422 |
| `POST api/v1/auth/verify` | `AccountTest::test_registration_verification_session_and_logout`, `AccountTest::test_reset_grant_is_single_use_and_revokes_tokens` | 422 |
| `POST api/v1/auth/{provider}` | `IdentityTest::test_browser_redirect_is_bound_to_the_requesting_client`, `IdentityTest::test_provider_audience_signature_and_replay` | 401, 422 |
| `GET api/v1/auth/{provider}/callback` | `IdentityTest::test_browser_redirect_is_bound_to_the_requesting_client` |  |
| `POST api/v1/auth/{provider}/callback` | `IdentityTest::test_browser_redirect_is_bound_to_the_requesting_client` |  |
| `POST api/v1/auth/{provider}/link` | `IdentityTest::test_provider_audience_signature_and_replay` |  |
| `POST api/v1/auth/{provider}/nonce` | `IdentityTest::test_provider_audience_signature_and_replay` | 503 |
| `POST api/v1/auth/{provider}/start` | `IdentityTest::test_browser_redirect_is_bound_to_the_requesting_client` |  |
| `POST api/v1/broadcasting/auth` | `ReverbTest::test_private_delivery_over_local_websocket` | 403 |
| `PATCH api/v1/comments/{comment}` | `PostTest::test_thread_replies_and_comment_access` | 403 |
| `DELETE api/v1/comments/{comment}` | `PostTest::test_thread_replies_and_comment_access` | 403 |
| `PUT api/v1/comments/{comment}/like` | `PostTest::test_thread_replies_and_comment_access` |  |
| `DELETE api/v1/comments/{comment}/like` | `PostTest::test_thread_replies_and_comment_access` |  |
| `GET api/v1/conversations` | `MessagingTest::test_private_delivery_history_receipts_and_blocking` |  |
| `POST api/v1/conversations` | `MessagingTest::test_foreground_presence_is_private_session_scoped_and_expires`, `MessagingTest::test_only_sender_can_remove_a_message`, `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `MessagingTest::test_reply_links_are_thread_scoped_and_detach_on_delete` |  |
| `GET api/v1/conversations/unread` | `MessagingTest::test_private_delivery_history_receipts_and_blocking` |  |
| `PUT api/v1/conversations/{thread}/archive` | `MessagingTest::test_private_delivery_history_receipts_and_blocking` |  |
| `GET api/v1/conversations/{thread}/messages` | `MessagingTest::test_only_sender_can_remove_a_message`, `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `MessagingTest::test_reply_links_are_thread_scoped_and_detach_on_delete` | 403 |
| `POST api/v1/conversations/{thread}/messages` | `MessagingTest::test_only_sender_can_remove_a_message`, `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `MessagingTest::test_reply_links_are_thread_scoped_and_detach_on_delete`, `ReverbTest::test_private_delivery_over_local_websocket` | 403, 404 |
| `GET api/v1/conversations/{thread}/messages/{message}` | `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `MessagingTest::test_reply_links_are_thread_scoped_and_detach_on_delete` |  |
| `DELETE api/v1/conversations/{thread}/messages/{message}` | `MessagingTest::test_only_sender_can_remove_a_message`, `MessagingTest::test_reply_links_are_thread_scoped_and_detach_on_delete` | 404 |
| `PUT api/v1/conversations/{thread}/read` | `MessagingTest::test_private_delivery_history_receipts_and_blocking` |  |
| `POST api/v1/conversations/{thread}/typing` | `MessagingTest::test_private_delivery_history_receipts_and_blocking` |  |
| `GET api/v1/feed` | `PostTest::test_actions_counts_retry_visibility_and_reports`, `PostTest::test_create_edit_and_delete`, `PostTest::test_images_and_followers_only_feed` |  |
| `GET api/v1/health` | `ApiBoundaryTest::test_health_contract_and_origin_filter` |  |
| `GET api/v1/me` | `AccountTest::test_registration_verification_session_and_logout` | 401 |
| `DELETE api/v1/me` | `AvatarTest::test_avatar_and_account_removal` | 422 |
| `PATCH api/v1/me` | `AvatarTest::test_avatar_and_account_removal`, `ProfileTest::test_profile_ownership_and_preference_boundaries` | 401, 422 |
| `GET api/v1/me/blocks` | `PeopleTest::test_mutual_follow_block_and_unblock` |  |
| `GET api/v1/me/bookmarks` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `GET api/v1/me/bookmarks/reels` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `PUT api/v1/me/devices` | `ActivityTest::test_device_inbox_read_and_invalid_receipt`, `ActivityTest::test_logout_removes_only_the_current_device_registration` | 409 |
| `DELETE api/v1/me/devices/{device}` | `ActivityTest::test_device_inbox_read_and_invalid_receipt` |  |
| `GET api/v1/me/follow-requests` | `PeopleTest::test_private_requests_and_authorization` |  |
| `PUT api/v1/me/follow-requests/{person}` | `PeopleTest::test_private_requests_and_authorization` | 404 |
| `DELETE api/v1/me/follow-requests/{person}` | `PeopleTest::test_private_requests_and_authorization` |  |
| `GET api/v1/me/posts` | `PostTest::test_create_edit_and_delete` |  |
| `GET api/v1/me/preferences` | `ProfileTest::test_profile_ownership_and_preference_boundaries` | 401 |
| `PATCH api/v1/me/preferences` | `PrivacyPreferencesTest::test_mention_preference_visibility_and_duplicate_edits`, `ProfileTest::test_profile_ownership_and_preference_boundaries` |  |
| `PUT api/v1/me/presence` | `MessagingTest::test_foreground_presence_is_private_session_scoped_and_expires` |  |
| `GET api/v1/me/realtime` | `ActivityTest::test_device_inbox_read_and_invalid_receipt` |  |
| `GET api/v1/me/reels` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `GET api/v1/me/reposts` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `GET api/v1/me/reposts/reels` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `POST api/v1/media` | `AvatarTest::test_avatar_and_account_removal`, `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `PostTest::test_images_and_followers_only_feed`, `StoryTest::test_story_access_replies_and_expiration` | 422 |
| `POST api/v1/media/reel-parts` | `VideoTest::test_reel_parts_reassemble_a_31_second_video` | 409 |
| `POST api/v1/media/videos` | `VideoTest::test_database_worker_processes_a_queued_reel`, `VideoTest::test_exact_boundary_with_real_video` | 413 |
| `GET api/v1/media/{media}` | `VideoTest::test_database_worker_processes_a_queued_reel`, `VideoTest::test_exact_boundary_with_real_video`, `VideoTest::test_reel_parts_reassemble_a_31_second_video` |  |
| `DELETE api/v1/media/{media}` | `AvatarTest::test_avatar_and_account_removal` | 409 |
| `GET api/v1/notifications` | `ActivityTest::test_device_inbox_read_and_invalid_receipt`, `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `StoryTest::test_story_access_replies_and_expiration` |  |
| `PUT api/v1/notifications/read-all` | `ActivityTest::test_device_inbox_read_and_invalid_receipt`, `MessagingTest::test_private_delivery_history_receipts_and_blocking` |  |
| `DELETE api/v1/notifications/{notification}` | `ActivityTest::test_device_inbox_read_and_invalid_receipt` |  |
| `PUT api/v1/notifications/{notification}/read` | `ActivityTest::test_device_inbox_read_and_invalid_receipt` | 404 |
| `POST api/v1/posts` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `PostTest::test_actions_counts_retry_visibility_and_reports`, `PostTest::test_create_edit_and_delete`, `PostTest::test_images_and_followers_only_feed`, `PostTest::test_thread_replies_and_comment_access`, `PostTest::test_views_count_unique_readers_only` | 422 |
| `GET api/v1/posts/{post}` | `PostTest::test_actions_counts_retry_visibility_and_reports` | 404 |
| `PATCH api/v1/posts/{post}` | `PostTest::test_create_edit_and_delete` | 403 |
| `DELETE api/v1/posts/{post}` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `PostTest::test_create_edit_and_delete` | 403 |
| `PUT api/v1/posts/{post}/bookmark` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `DELETE api/v1/posts/{post}/bookmark` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `GET api/v1/posts/{post}/comments` | `PostTest::test_thread_replies_and_comment_access` |  |
| `POST api/v1/posts/{post}/comments` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `PostTest::test_thread_replies_and_comment_access` |  |
| `PUT api/v1/posts/{post}/interest` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `DELETE api/v1/posts/{post}/interest` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `PUT api/v1/posts/{post}/like` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `DELETE api/v1/posts/{post}/like` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `GET api/v1/posts/{post}/likes` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `PUT api/v1/posts/{post}/repost` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `DELETE api/v1/posts/{post}/repost` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `POST api/v1/posts/{post}/shares` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `POST api/v1/posts/{post}/views` | `PostTest::test_views_count_unique_readers_only` |  |
| `PATCH api/v1/reel-comments/{comment}` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reel-comments/{comment}` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `PUT api/v1/reel-comments/{comment}/like` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reel-comments/{comment}/like` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `GET api/v1/reels` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `POST api/v1/reels` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `VideoTest::test_exact_boundary_with_real_video` |  |
| `GET api/v1/reels/{reel}` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `PATCH api/v1/reels/{reel}` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reels/{reel}` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `VideoTest::test_exact_boundary_with_real_video` |  |
| `PUT api/v1/reels/{reel}/bookmark` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reels/{reel}/bookmark` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `GET api/v1/reels/{reel}/comments` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `POST api/v1/reels/{reel}/comments` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `VideoTest::test_exact_boundary_with_real_video` |  |
| `PUT api/v1/reels/{reel}/interest` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reels/{reel}/interest` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `PUT api/v1/reels/{reel}/like` | `ActivityTest::test_publication_and_interaction_notifications_are_delivered_once`, `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reels/{reel}/like` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `GET api/v1/reels/{reel}/likes` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `PUT api/v1/reels/{reel}/repost` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `DELETE api/v1/reels/{reel}/repost` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `POST api/v1/reels/{reel}/shares` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `POST api/v1/reels/{reel}/views` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `POST api/v1/reports` | `PostTest::test_actions_counts_retry_visibility_and_reports` |  |
| `GET api/v1/search` | `SearchTest::test_explore_filters_visibility_and_hashtags` | 422 |
| `GET api/v1/stories` | `StoryTest::test_story_access_replies_and_expiration` |  |
| `POST api/v1/stories` | `StoryTest::test_story_access_replies_and_expiration`, `StoryTest::test_text_stories_need_nonempty_text_and_no_attachment` | 422 |
| `GET api/v1/stories/{story}` | `StoryTest::test_story_access_replies_and_expiration`, `StoryTest::test_text_stories_need_nonempty_text_and_no_attachment` | 404 |
| `DELETE api/v1/stories/{story}` | `StoryTest::test_story_access_replies_and_expiration` | 403 |
| `PUT api/v1/stories/{story}/like` | `StoryTest::test_story_access_replies_and_expiration` |  |
| `DELETE api/v1/stories/{story}/like` | `StoryTest::test_story_access_replies_and_expiration` |  |
| `POST api/v1/stories/{story}/replies` | `StoryTest::test_story_access_replies_and_expiration` | 403, 404 |
| `PUT api/v1/stories/{story}/view` | `StoryTest::test_story_access_replies_and_expiration` |  |
| `GET api/v1/users/availability` | `AccountTest::test_registration_verification_session_and_logout` |  |
| `GET api/v1/users/{person}` | `PeopleTest::test_mutual_follow_block_and_unblock`, `PeopleTest::test_private_requests_and_authorization` | 404 |
| `PUT api/v1/users/{person}/block` | `MessagingTest::test_private_delivery_history_receipts_and_blocking`, `PeopleTest::test_mutual_follow_block_and_unblock`, `PostTest::test_images_and_followers_only_feed` |  |
| `DELETE api/v1/users/{person}/block` | `PeopleTest::test_mutual_follow_block_and_unblock` |  |
| `PUT api/v1/users/{person}/follow` | `ActivityTest::test_device_inbox_read_and_invalid_receipt`, `PeopleTest::test_mutual_follow_block_and_unblock`, `PeopleTest::test_private_requests_and_authorization`, `PostTest::test_images_and_followers_only_feed`, `StoryTest::test_story_access_replies_and_expiration` | 401, 404, 422 |
| `DELETE api/v1/users/{person}/follow` | `PeopleTest::test_private_requests_and_authorization` |  |
| `GET api/v1/users/{person}/followers` | `PeopleTest::test_private_requests_and_authorization` | 403 |
| `GET api/v1/users/{person}/following` | `PeopleTest::test_mutual_follow_block_and_unblock` |  |
| `GET api/v1/users/{person}/posts` | `PostTest::test_create_edit_and_delete`, `PostTest::test_views_count_unique_readers_only` |  |
| `GET api/v1/users/{person}/reels` | `VideoTest::test_exact_boundary_with_real_video` |  |
| `GET api/v1/users/{person}/stories` | `StoryTest::test_story_access_replies_and_expiration` |  |
