# Source cross-reference

104 source files, 404 callback, link and gesture sites including forwarded props and layout events. These are source occurrences, not distinct user actions. See the integration matrix for behavior. Run node docs/audit.cjs --current from the repository root. 30 screens. 323 primary input, activation, pagination, link, close and gesture sites. See [audit definitions](backend-integration-final-report.md).

## app/(auth)/_layout.tsx

Stack



## app/(auth)/forgot-password.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, Text, AuthField, PrimaryButton

- 1 Local L63 `onChangeText={(value) => { setError(''); setContact(value); }}`
- 2 Exercised L75 `onPress={submit}`

## app/(auth)/index.tsx

SafeAreaView, ScrollView, View, Image, Text, Pressable, FontAwesome5, TextInput, FieldMessage, Feather

- 3 Simulated L39 `onPress={() => open('google', profile)}`
- 4 Simulated L48 `onPress={() => open('apple', profile)}`
- 5 Local L56 `onPress={() => { reset(); setSignup(!signup); }}`
- 6 Local L71 `onChangeText={(value) => { clear('name'); setName(value); }}`
- 7 Local L84 `onChangeText={(value) => { clear('username'); setUsername(value); }}`
- 8 Local L90 `onPress={() => router.push('/terms')}`
- 9 Local L97 `onPress={() => { clear('accepted'); accept(!accepted); }}`
- 10 Local L119 `onPress={() => router.push('/(auth)/sign-in')}`
- 11 Local L127 `onPress={() => router.push('/(auth)/sign-up')}`
- 12 Local L137 `onPress={() => { setGuest(); router.replace('/(tabs)'); }}`

## app/(auth)/sign-in.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, AuthField, Pressable, Feather, Text, FieldMessage, PrimaryButton

- L63 `onBack={() => { if (router.canGoBack()) router.back(); else router.replace('/(auth)'); }}`
- 13 Local L73 `onChangeText={(value) => { clear('email'); setIdentifier(value); }}`
- 14 Local L84 `onChangeText={(value) => { clear('password'); if (errors.email === 'Invalid email or password.') clear('email'); setPassword(value); }}`
- 15 Local L94 `onPress={() => setShowPassword((value) => !value)}`
- 16 Local L106 `onPress={() => router.push('/(auth)/forgot-password')}`
- 17 Exercised L116 `onPress={submit}`
- 18 Local L122 `onPress={() => router.push('/(auth)/sign-up')}`

## app/(auth)/sign-up.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, AuthField, Pressable, Feather, Text, FieldMessage, PrimaryButton

- L89 `onBack={() => (router.canGoBack() ? router.back() : router.replace('/(auth)'))}`
- 19 Local L96 `onChangeText={(value) => { clear('name'); setName(value); }}`
- 20 Exercised L107 `onChangeText={(value) => { clear('username'); setUsername(value.replace(/^@/, '')); }}`
- 21 Local L118 `onChangeText={(value) => { clear('email'); setEmail(value); }}`
- 22 Local L130 `onChangeText={(value) => { clear('password'); setPassword(value); }}`
- 23 Local L140 `onPress={() => setShowPassword((value) => !value)}`
- 24 Local L154 `onPress={() => { clear('accepted'); setAccepted(!accepted); }}`
- 25 Local L168 `onPress={(event) => { event.stopPropagation(); router.push('/terms'); }}`
- 26 Local L178 `onPress={(event) => { event.stopPropagation(); router.push('/privacy'); }}`
- 27 Exercised L195 `onPress={submit}`
- 28 Local L200 `onPress={() => router.replace('/(auth)/sign-in')}`

## app/(auth)/verify.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, AuthField, TextInput, FieldMessage, PrimaryButton, Text

- 29 Local L118 `onChangeText={(value) => { clear('password'); clear('confirmation'); clear('password_confirmation'); setPassword(value); }}`
- 30 Local L131 `onChangeText={(value) => { clear('confirmation'); clear('password_confirmation'); setConfirmation(value); }}`
- L152 `onFocus={() => focus(index)}`
- L153 `onBlur={() => focus(-1)}`
- L154 `onKeyPress={({ nativeEvent }) => { if (nativeEvent.key === 'Backspace' && !digit && index > 0) { change(index - 1, ''); boxes.current[index - 1]?.focus(); } }}`
- 31 Local L160 `onChangeText={(value) => change(index, value)}`
- 32 Exercised L185 `onPress={() => submit()}`
- 33 Exercised L197 `onPress={() => submit(true)}`

## app/(tabs)/_layout.tsx

Tabs, LiquidTabBar, Tabs.Screen



## app/(tabs)/create.tsx

VideoView, SafeAreaView, View, ScreenHeader, Pressable, Text, ScrollView, Feather, Avatar, GrowingTextInput, VideoPreview, PhotoCrop, LocationPicker, PrimaryButton

- 34 Exercised L279 `onPress={publish}`
- 35 Local L300 `onPress={() => { setError(''); setContentType(item); }}`
- 36 Local L328 `onChangeText={(value) => { setError(''); setCaption(value); }}`
- 38 Local L373 `onPress={() => { setVideo(undefined); }}`
- 39 Local L384 `onPress={pick(chooseVideo)}`
- L409 `onRemove={() => setImages((old) => old.filter((a) => a.uri !== image.uri))}`
- 40 Local L415 `onPress={pick(chooseImage)}`
- L433 `onChange={setPlace}`
- 41 Local L448 `onPress={() => setAudience(item)}`
- 42 Exercised L478 `onPress={publish}`

## app/(tabs)/explore.tsx

SafeAreaView, View, Animated.ScrollView, Feather, TextInput, Pressable, RowsSkeleton, Text, GridSkeleton, ReelPreview, Avatar, Image, LocationLine, Animated.View, ScreenHeader

- L51 `onScroll={scroll}`
- 43 Exercised L68 `onChangeText={(value) => { setQuery(value); setTopic(''); }}`
- 44 Exercised L80 `onPress={() => setQuery('')}`
- 45 Exercised L87 `onPress={() => more()}`
- 46 Exercised L95 `onPress={() => { setTopic(''); setQuery('#' + tag.name); }}`
- 47 Local L118 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } }) }`
- 48 Local L125 `onPress={() => router.navigate('/(tabs)/create')}`
- 49 Local L141 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 50 Local L148 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 51 Exercised L158 `onPress={() => toggleFollow(person.id)}`
- 52 Local L185 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 53 Exercised L234 `onPress={() => setTopic('')}`
- 54 Local L244 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 55 Exercised L299 `onPress={() => setTopic(item.title)}`
- 56 Local L316 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 57 Local L323 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 58 Exercised L332 `onPress={() => toggleFollow(person.id)}`
- 59 Local L369 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 60 Exercised L389 `onPress={() => more(key)}`
- L397 `onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}`

## app/(tabs)/index.tsx

View, Image, Animated.Text, Pressable, Avatar, Text, Feather, PostOptions, LocationLine, PostCaption, Ionicons, RepostButton, ManageComment, CommentHeart, SendingPreview, GrowingTextInput, SafeAreaView, KeyboardAvoidingView, Animated.ScrollView, RefreshControl, ScrollView, Story, StoriesSkeleton, Loader, ReelPreview, ReelRailSkeleton, Post, PostSkeleton, Animated.View, HomeBrand

- 61 Local L128 `onPress={() => own && !hasStory ? router.push( useSocialStore.getState().isAuthenticated ? '/stories/create' : '/(auth)/sign-in', ) : router.push({ pathname: '/stories/[id]', params: { id: userId } }) }`
- 62 Local L147 `onPress={() => router.push( useSocialStore.getState().isAuthenticated ? '/stories/create' : '/(auth)/sign-in', ) }`
- L294 `onSave={onSave}`
- L295 `onClose={() => setOptionsOpen(false)}`
- 63 Local L300 `onPress={() => row.owned ? router.navigate('/(tabs)/profile') : router.push({ pathname: '/user/[id]', params: { id: post.author.id } }) }`
- 64 Exercised L320 `onPress={onFollow}`
- 65 Exercised L325 `onPress={onFollow}`
- 66 Local L334 `onPress={() => setOptionsOpen(true)}`
- 67 Local L347 `onPress={() => router.push({ pathname: '/post/image', params: { postId: post.id }, }) }`
- 68 Exercised L372 `onPress={like}`
- 69 Exercised L386 `onPress={open}`
- 70 Exercised L392 `onPress={() => change('repost')}`
- 71 Exercised L396 `onPress={() => options('share')}`
- 72 Exercised L407 `onPress={onSave}`
- 73 Local L422 `onPress={open}`
- L434 `onReply={() => { setReply(entry); setCommentDraft('@' + entry.author.handle + ' '); commentInput.current?.focus(); }}`
- L439 `onChange={(saved) => { setEntries((old) => saved ? old.map((c) => (c.id === saved.id ? saved : c)) : old.filter((c) => c.id !== entry.id), ); if (!saved) { if (reply?.id === entry.id) { setReply(null); setCommentDraft(''); } update({ comments: Math.max(0, totalComments - 1) }); } }}`
- L457 `onToggle={() => toggleComment('/comments/' + entry.id + '/like', entry.liked, (liked) => setEntries((old) => old.map((c) => (c.id === entry.id ? { ...c, liked } : c))), ).catch((e) => setError(e.message)) }`
- 74 Local L469 `onPress={() => { setReply(null); setCommentDraft(''); }}`
- 75 Local L488 `onChangeText={(value) => { setCommentError(''); setCommentDraft(value); }}`
- L496 `onFocus={() => setCommentsOpen(true)}`
- 76 Exercised L504 `onPress={() => { onComment(commentDraft.trim()); }}`
- 77 Local L515 `onPress={() => setEmojiPickerOpen((open) => !open)}`
- 78 Local L532 `onPress={() => { setCommentDraft((draft) => '${draft}${emoji}'); setEmojiPickerOpen(false); }}`
- L597 `onScroll={onFeedScroll}`
- 79 Callback L607 `onRefresh={refresh}`
- 80 Exercised L618 `onPress={media.refresh}`
- 81 Local L628 `onPress={() => stories.length ? router.push({ pathname: '/stories/[id]', params: { id: stories[0].id } }) : router.push(signed ? '/stories/create' : '/(auth)/sign-in') }`
- 82 Exercised L670 `onPress={media.storyPage.more}`
- 83 Local L679 `onPress={() => router.navigate('/(tabs)/reels')}`
- 84 Local L693 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 85 Exercised L701 `onPress={media.reelPage.more}`
- 86 Local L707 `onPress={() => router.navigate(signed ? '/(tabs)/create' : '/(auth)/sign-in')}`
- 87 Exercised L725 `onPress={() => item === 'Following' && !signed ? router.push('/(auth)/sign-in') : setFilter(item) }`
- 88 Local L740 `onPress={() => router.push('/(auth)/sign-in')}`
- 89 Exercised L767 `onPress={feed.more}`
- 90 Local L778 `onPress={() => router.push('/explore')}`
- 91 Local L799 `onPress={() => router.push('/explore')}`
- 92 Local L806 `onPress={() => router.push(signed ? '/messages' : '/(auth)/sign-in')}`

## app/(tabs)/notifications.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Text, Pressable, Feather, Avatar, Loader, RowsSkeleton

- 93 Exercised L118 `onPress={() => markRead()}`
- 94 Exercised L138 `onPress={() => markRead(n)}`
- 95 Exercised L181 `onPress={() => follow(n)}`
- 96 Exercised L197 `onPress={() => resolve(n, label === 'Accept')}`
- 97 Exercised L207 `onPress={() => remove(n)}`
- 98 Exercised L223 `onPress={ page.error === 'Sign in to continue.' ? () => router.push('/(auth)/sign-in') : page.more }`

## app/(tabs)/profile.tsx

SafeAreaView, View, Text, Pressable, ScreenHeader, Feather, ScrollView, Image, Avatar, Connections, GridSkeleton, ViewBadge, Loader

- 99 Local L95 `onPress={() => router.push('/(auth)/sign-in')}`
- 100 Local L107 `onPress={() => router.push('/settings')}`
- 101 Local L130 `onPress={() => router.push('/profile/edit')}`
- 102 Local L134 `onPress={() => router.push('/settings')}`
- 103 Exercised L156 `onPress={() => open('followers')}`
- 104 Exercised L161 `onPress={() => open('following')}`
- 105 Exercised L167 `onPress={() => reload((v) => v + 1)}`
- 106 Exercised L172 `onPress={() => open('follow-requests')}`
- 107 Exercised L175 `onPress={() => open('blocks')}`
- 108 Exercised L203 `onPress={() => setTab(item)}`
- 109 Exercised L216 `onPress={clips.more}`
- 110 Exercised L225 `onPress={more}`
- L229 `onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}`
- 111 Local L235 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 112 Local L260 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 113 Local L297 `onPress={() => router.navigate('/(tabs)/create')}`
- 114 Exercised L304 `onPress={clips.more}`
- 115 Exercised L311 `onPress={more}`

## app/(tabs)/reels.tsx

ReelsScreen



## app/+html.tsx

html, head, meta, ScrollViewStyleReset, style, body



## app/+not-found.tsx

Stack.Screen, View, Text, Link

- 116 Local L13 `href="/"`

## app/_layout.tsx

GestureHandlerRootView, ThemeProvider, StatusBar, Stack, Stack.Screen, SocialNotice, CopyNotice



## app/about.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Image, Text, Feather



## app/help.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Feather, Text



## app/index.tsx

Redirect, View, Animated.View, Image, Text, Loader, PrimaryButton

- 117 Local L69 `href={isGuest || isAuthenticated ? '/(tabs)' : onboarded ? '/(auth)' : '/onboarding'}`
- 118 Exercised L93 `onPress={() => { setLoadDelayed(false); setAttempt((n) => n + 1); if (!hydrated) void useSocialStore.persist.rehydrate(); }}`

## app/messages/[id].tsx

Pressable, Text, Image, View, Feather, SafeAreaView, ChatSkeleton, KeyboardAvoidingView, Avatar, ScrollView, Loader, Fragment, ReplyQuote, ReelAttachment, ChatPhoto, GrowingTextInput, ChatActions, Modal, GestureHandlerRootView, SwipePhoto

- 335 Local L50 `onPress={() => jump(quote.id)}`
- 119 Local L94 `onPress={onOpen}`
- 328 Local L95 `onLongPress={onHold}`
- L101 `onLoad={({ source }) => { if (source.width && source.height) setRatio(source.width / source.height); }}`
- 120 Local L116 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id } })}`
- 121 Local L201 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))}`
- 122 Exercised L208 `onPress={chat.retry}`
- 123 Local L259 `onPress={() => router.back()}`
- 124 Local L267 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}`
- 125 Local L281 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}`
- L292 `onLayout={showLatest}`
- L293 `onContentSizeChange={ messages.length <= 40 || chat.busy || !history.loading ? showLatest : undefined }`
- 126 Exercised L299 `onPress={history.refresh}`
- 127 Exercised L309 `onPress={history.more}`
- L329 `onLayout={(e) => { const y = e.nativeEvent.layout.y; positions.current.set(message.id, y); if (jumpTarget === message.id) reveal(message.id, y); }}`
- 329 Local L341 `onLongPress={() => select(message)}`
- 128 Local L355 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: message.post_id! } }) }`
- L365 `onHold={() => select(message)}`
- L368 `onOpen={() => setOpenPhoto(a.url)}`
- L397 `onOpen={() => setOpenPhoto(chat.photo!.uri)}`
- 336 Local L440 `onPress={() => chat.setQuote()}`
- 129 Local L460 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 130 Local L476 `onPress={() => setReplying(false)}`
- 131 Exercised L485 `onPress={() => { chat.retry(); void history.refresh(); }}`
- 132 Local L494 `onPress={() => chat.setPhoto(undefined)}`
- 133 Exercised L503 `onPress={() => attachPhoto().catch(() => chat.setError('Could not open photos.'))}`
- 134 Exercised L513 `onChangeText={chat.change}`
- 136 Exercised L521 `onPress={send}`
- 137 Local L569 `onRequestClose={() => setOpenPhoto(null)}`
- L571 `onClose={() => setOpenPhoto(null)}`

## app/messages/index.tsx

SafeAreaView, ChatActions, ScreenHeader, ScrollView, View, Feather, TextInput, Text, Pressable, Avatar, Loader, RowsSkeleton

- 139 Exercised L126 `onChangeText={setQuery}`
- 140 Local L150 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}`
- 141 Exercised L172 `onPress={inbox.refresh}`
- 142 Local L182 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}`
- 143 Local L186 `onLongPress={() => select({ id, peer: user, last_body, unread, updated_at })}`
- 144 Exercised L216 `onPress={inbox.more}`

## app/onboarding.tsx

SafeAreaView, ScrollView, View, Image, Text, Feather, PrimaryButton, Pressable

- 145 Local L90 `onPress={() => start(true)}`
- 146 Local L93 `onPress={() => start(false)}`

## app/post-comments.tsx

CommentKeyboardView, Pressable, View, PostContent

- 337 Local L11 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`

## app/post/[id].tsx

CommentKeyboardView, PostContent, SafeAreaView, Pressable, Text, PostSkeleton, View, Feather, PostOptions, ScrollView, Avatar, LocationLine, Image, PostCaption, Connections, ManageComment, CommentHeart, Loader, RowsSkeleton, SendingPreview, GrowingTextInput

- 147 Local L115 `onPress={back}`
- 148 Exercised L119 `onPress={() => retry((x) => x + 1)}`
- 149 Local L225 `onPress={back}`
- 150 Local L235 `onPress={() => setOptionsOpen(true)}`
- L246 `onSave={() => act('bookmark')}`
- L247 `onClose={() => setOptionsOpen(false)}`
- L248 `onDeleted={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- 151 Local L260 `onPress={() => row.owned ? router.navigate('/(tabs)/profile') : router.push({ pathname: '/user/[id]', params: { id: post.author.id } }) }`
- 152 Local L279 `onPress={() => router.push({ pathname: '/post/image', params: { postId: post.id }, }) }`
- 153 Exercised L298 `onPress={() => showLikes(true)}`
- L312 `onReply={() => { setParent(comment.id); setDraft('@${comment.author.handle} '); inputRef.current?.focus(); }}`
- L317 `onChange={(saved) => { if (saved) page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c))); else { if (parent === comment.id) { setParent(null); setDraft(''); } void page.refresh(); retry((v) => v + 1); } }}`
- L332 `onToggle={() => toggleComment('/comments/' + comment.id + '/like', comment.liked, (liked) => page.setRows((old) => old.map((c) => (c.id === comment.id ? { ...c, liked } : c)), ), ).catch((e) => setError(e.message)) }`
- 155 Exercised L355 `onPress={page.more}`
- 156 Local L365 `onPress={() => { setParent(null); setDraft(''); }}`
- 157 Local L380 `onChangeText={(value) => { setCommentError(''); setDraft(value); }}`
- 158 Local L393 `onPress={() => setEmojiPickerOpen((open) => !open)}`
- 159 Exercised L402 `onPress={submit}`
- 160 Local L420 `onPress={() => { setDraft((value) => '${value}${emoji}'); setEmojiPickerOpen(false); }}`

## app/post/image.tsx

View, SwipePhoto, Pressable, Text, Loader, FlatList

- L63 `onClose={close}`
- 165 Exercised L64 `onPress={() => setRetry((x) => x + 1)}`
- L85 `onZoom={setZoomed}`
- L85 `onClose={close}`

## app/privacy.tsx

View, Text, Switch, SafeAreaView, ScreenHeader, ScrollView, Feather, Loader, Pressable, PrivacyToggle

- 167 Exercised L33 `onValueChange={(value) => account.save(field, value)}`
- 168 Exercised L55 `onPress={account.retry}`

## app/profile/edit.tsx

SafeAreaView, KeyboardAvoidingView, View, Pressable, Feather, Text, ScrollView, Loader, PrimaryButton, Avatar, FieldMessage, TextInput, GrowingTextInput

- 169 Local L136 `onPress={close}`
- 170 Exercised L142 `onPress={save}`
- 171 Exercised L161 `onPress={() => { setPhase('loading'); setAttempt((n) => n + 1); }}`
- 172 Local L168 `onPress={() => router.push('/(auth)/sign-in')}`
- 173 Local L191 `onPress={pickAvatar}`
- 174 Local L196 `onPress={pickAvatar}`
- 175 Local L207 `onChangeText={(value) => { clear('name'); setName(value); }}`
- 176 Local L223 `onChangeText={(value) => { clear('username'); setUsername(value.replace(/^@/, '')); }}`
- 177 Local L240 `onChangeText={(value) => { clear('bio'); setBio(value); }}`
- 178 Exercised L256 `onPress={save}`

## app/reels/[id].tsx

ReelsScreen



## app/saved.tsx

SafeAreaView, ScreenHeader, ScrollView, Pressable, Image, View, Text, Feather, Loader, RowsSkeleton

- 179 Local L25 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 180 Exercised L56 `onPress={error === 'Sign in to continue.' ? () => router.push('/(auth)/sign-in') : more}`

## app/settings.tsx

Row, View, Feather, Text, SafeAreaView, ScreenHeader, ScrollView, SettingsRow, Loader, Pressable, Switch, Modal, PrimaryButton, TextInput

- 181 Local L44 `onPress={onPress}`
- 182 Local L110 `onPress={() => router.push('/profile/edit')}`
- 183 Local L116 `onPress={() => router.push('/privacy')}`
- 184 Local L122 `onPress={() => router.push('/saved')}`
- 185 Local L128 `onPress={() => router.push('/(auth)/forgot-password')}`
- 186 Simulated L133 `onPress={() => identity.open('google')}`
- 187 Simulated L138 `onPress={() => identity.open('apple')}`
- 188 Exercised L151 `onPress={account.retry}`
- 189 Exercised L169 `onValueChange={(value) => account.save('pushNotifications', value)}`
- 190 Exercised L185 `onValueChange={(value) => account.save('emailUpdates', value)}`
- 191 Local L196 `onPress={() => setAppearanceOpen(true)}`
- 192 Local L202 `onPress={() => setLanguageOpen(true)}`
- 193 Local L211 `onPress={() => router.push('/about')}`
- 194 Local L217 `onPress={() => router.push('/help')}`
- 195 Local L223 `onPress={() => router.push('/terms')}`
- 196 Local L229 `onPress={() => router.push('/privacy')}`
- 197 Local L233 `onPress={() => { setLogoutError(''); remove(false); setLogoutOpen(true); }}`
- 198 Local L245 `onPress={() => { setPassword(''); setLogoutError(''); remove(true); setLogoutOpen(true); }}`
- 199 Local L261 `onRequestClose={() => setLanguageOpen(false)}`
- 200 Local L269 `onPress={() => setLanguageOpen(false)}`
- 201 Local L279 `onRequestClose={() => { if (!leaving) { setPassword(''); setLogoutOpen(false); } }}`
- 202 Local L315 `onChangeText={(value) => { setLogoutError(''); setPassword(value); }}`
- 203 Exercised L338 `onPress={logout}`
- 204 Local L343 `onPress={() => { setPassword(''); setLogoutOpen(false); }}`
- 205 Local L358 `onRequestClose={() => setAppearanceOpen(false)}`
- 206 Local L374 `onPress={() => { setAppearance(mode); setAppearanceOpen(false); }}`
- 207 Local L388 `onPress={() => setAppearanceOpen(false)}`

## app/stories/[id].tsx

VideoView, Story, SafeAreaView, Pressable, Feather, Text, Loader, GestureDetector, View, StatusBar, TextStory, StoryVideo, Image, KeyboardAvoidingView, PlaybackProgress, Avatar, SendingPreview, GrowingTextInput, Ionicons

- L72 `onFirstFrameRender={ready}`
- 208 Local L261 `Gesture.Pan()`
- 209 Local L278 `onPress={close}`
- 210 Exercised L281 `onPress={reset}`
- L289 `onAccessibilityEscape={close}`
- L302 `onLoad={() => setReady(true)}`
- L303 `onError={failed}`
- 211 Local L338 `onPress={close}`
- 212 Local L347 `onPress={() => setReplying(false)}`
- 213 Exercised L353 `onPress={retreat}`
- 214 Exercised L358 `onPress={advance}`
- 215 Exercised L366 `onPress={reset}`
- 216 Local L372 `onPress={() => setConfirm(false)}`
- 217 Exercised L375 `onPress={() => act('delete')}`
- 218 Local L391 `onPress={() => setConfirm(true)}`
- 219 Local L405 `onChangeText={(value) => { setReplyError(''); setDraft(value); }}`
- 221 Exercised L416 `onPress={submit}`
- 222 Local L425 `onPress={() => setReplying(true)}`
- 223 Exercised L439 `onPress={() => act('like')}`

## app/stories/create.tsx

VideoView, SafeAreaView, View, Pressable, Feather, Text, KeyboardAvoidingView, ScrollView, Preview, Image, StoryBackground, GrowingTextInput, PrimaryButton

- 224 Local L193 `onPress={close}`
- L213 `onLayout={() => { if (input.current?.isFocused()) reveal(); }}`
- L216 `onContentSizeChange={() => { if (input.current?.isFocused()) reveal(); }}`
- 225 Exercised L231 `onPress={() => (type === 'text' ? write() : pick(type === 'video'))}`
- L252 `onLayout={(e) => setHeight(e.nativeEvent.layout.height)}`
- 226 Exercised L265 `onPress={() => pick(video)}`
- 227 Exercised L275 `onPress={() => (textOnly ? write() : pick())}`
- L303 `onFocus={() => requestAnimationFrame(reveal)}`
- 228 Local L306 `onChangeText={(value) => { setCaption(value); setError(''); }}`
- 229 Exercised L351 `onPress={share}`

## app/terms.tsx

SafeAreaView, ScreenHeader, ScrollView, Text



## app/user/[id].tsx

SafeAreaView, Text, View, RowsSkeleton, GridSkeleton, Redirect, Pressable, Feather, ScrollView, Image, Avatar, Connections, ViewBadge, Loader

- 230 Local L101 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- 231 Exercised L106 `onPress={() => reload((x) => x + 1)}`
- 232 Local L118 `href="/(tabs)/profile"`
- 233 Local L148 `onPress={() => router.back()}`
- 234 Local L155 `onPress={message}`
- 235 Exercised L181 `onPress={() => (signed ? open('followers') : router.push('/(auth)/sign-in'))}`
- 236 Exercised L189 `onPress={() => (signed ? open('following') : router.push('/(auth)/sign-in'))}`
- 237 Exercised L209 `onPress={() => change()}`
- 238 Local L216 `onPress={message}`
- 239 Local L222 `onPress={() => { setMenu(!menu); ask(false); }}`
- 240 Local L234 `onPress={() => router.push('/settings')}`
- 241 Exercised L239 `onPress={() => (confirm ? change(true) : ask(true))}`
- 242 Exercised L246 `onPress={reportUser}`
- L254 `onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}`
- 330 Local L261 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 243 Local L286 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 244 Exercised L310 `onPress={feed.more}`
- 245 Exercised L320 `onPress={feed.more}`
- 331 Review L333 `onPress={reels.more}`

## components/Themed.tsx

DefaultText, DefaultView



## components/useColorScheme.ts





## components/useColorScheme.web.ts





## constants/Colors.ts





## src/components/Avatar.tsx

View, Feather, Image



## src/components/CommentHeart.tsx

Pressable, Ionicons

- 246 Exercised L21 `onPress={onToggle}`

## src/components/Connections.tsx

Modal, SafeAreaView, View, Text, ScrollView, Pressable, Avatar, Loader, RowsSkeleton

- 247 Local L44 `onRequestClose={close}`
- 248 Local L50 `onPress={close}`
- 249 Local L63 `onPress={() => { close(); router.push({ pathname: '/user/[id]', params: { id: person.id } }); }}`
- 250 Exercised L75 `onPress={() => change(person.id, true)}`
- 251 Exercised L80 `onPress={() => change(person.id)}`
- 252 Exercised L93 `onPress={page.more}`
- 253 Exercised L97 `onPress={page.more}`

## src/components/LikeHeart.tsx

Animated.View, Ionicons



## src/components/LocationPicker.tsx

Pressable, Feather, View, Text, Modal, SafeAreaView, KeyboardAvoidingView, TextInput, FlatList

- 254 Local L52 `onPress={() => { setCity(''); setQuery(''); setOpen(true); }}`
- 255 Local L65 `onRequestClose={() => setOpen(false)}`
- 256 Local L75 `onPress={() => setOpen(false)}`
- 257 Local L80 `onPress={() => save('')}`
- 258 Local L86 `onChangeText={setCity}`
- 259 Local L95 `onChangeText={setQuery}`
- 260 Local L102 `onPress={() => save(city.trim())}`
- 261 Local L116 `onPress={() => save([city.trim(), item.name].filter(Boolean).join(', '))}`

## src/components/ManageComment.tsx

Pressable, Feather, Text, View, Modal, KeyboardAvoidingView, ScrollView, GrowingTextInput

- 262 Exercised L88 `onPress={press}`
- L111 `onAccessibilityAction={open}`
- 263 Local L112 `onLongPress={open}`
- 264 Local L143 `onRequestClose={close}`
- L144 `onDismiss={() => { if (replying) { setReplying(false); onReply(); } }}`
- 265 Local L163 `onPress={close}`
- 266 Local L205 `onChangeText={setDraft}`

## src/components/PhotoCrop.tsx

View, Text, GestureDetector, Animated.View, Image, Pressable, Feather

- 267 Local L61 `Gesture.Pan()`
- 268 Local L79 `Gesture.Pinch()`
- 269 Local L98 `Gesture.Simultaneous(pinch, pan)`
- L100 `onLayout={(e) => setSize(e.nativeEvent.layout.width)}`
- 270 Local L125 `onPress={action}`

## src/components/PlaybackProgress.tsx

View, Animated.View



## src/components/PostCaption.tsx

CopyableText, Pressable, Text, Modal, SafeAreaView, View, Avatar, LocationLine, Feather, ScrollView, CopyNotice

- 271 Local L42 `onPress={() => setOpen(true)}`
- 272 Local L47 `onRequestClose={close}`
- 273 Local L63 `onPress={close}`

## src/components/PostOptions.tsx

Modal, KeyboardAvoidingView, Animated.View, Pressable, View, Image, Text, Feather, ScrollView, GrowingTextInput

- 274 Local L148 `onRequestClose={close}`
- L149 `onDismiss={runAction}`
- 275 Local L159 `onPress={close}`
- 276 Local L182 `onPress={close}`
- 277 Exercised L194 `onPress={() => (inline ? run() : choose(run))}`
- 278 Local L214 `onChangeText={setDraft}`
- 279 Exercised L243 `onPress={confirm}`
- 280 Local L260 `onPress={() => setMode('menu')}`

## src/components/RepostButton.tsx

Pressable, Animated.View, Feather

- 281 Exercised L39 `onPress={() => { if (!active) { progress.set(0.3); progress.set(withSpring(1, { damping: 12, stiffness: 180 })); } onPress(); }}`

## src/components/TextStory.tsx

View, StoryBackground, Text



## src/components/auth/AuthFrame.tsx

View, Pressable, Feather, Image, Text, TextInput, FieldMessage

- 282 Local L36 `onPress={handleBack}`
- 283 Local L90 `onChangeText={onChangeText}`

## src/components/auth/fields.tsx

Text



## src/components/navigation/LiquidTabBar.tsx

View, Feather, ActivityIndicator, Text, Animated.View, Pressable, CreateIcon, ReelsIcon, GlassView, BlurView, TabItem

- 284 Local L166 `onPress={() => { showTabBar(); Haptics.selectionAsync(); navigateToTab(route.key); }}`
- L281 `onLayout={(event) => slotWidth.set(event.nativeEvent.layout.width)}`

## src/components/navigation/metrics.ts





## src/components/navigation/scrollVisibility.ts





## src/components/reels/ReelControls.tsx

Pressable

- L34 `onLayout={(event) => { width.current = event.nativeEvent.layout.width; }}`
- L39 `onTouchStart={({ nativeEvent }) => { startY.current = nativeEvent.pageY; moved.current = false; }}`
- L43 `onTouchMove={({ nativeEvent }) => { if (Math.abs(nativeEvent.pageY - startY.current) > 10) moved.current = true; }}`
- 285 Local L46 `onLongPress={(event) => { if (moved.current) return; holding.current = true; onHold(event.nativeEvent.locationX < width.current / 2); }}`
- L51 `onPressOut={() => { if (!holding.current) return; holding.current = false; onRelease(); }}`
- 286 Exercised L56 `onPress={() => { if (moved.current) return; if (pending.current !== null) { clearTimeout(pending.current); pending.current = null; onDoubleTap(); return; } pending.current = setTimeout(() => { pending.current = null; onTap(); }, 240); }}`

## src/components/reels/ReelPreview.tsx

Pressable, Image, View, Feather, Text, LocationLine

- 287 Local L22 `onPress={onPress}`

## src/components/reels/ReelsScreen.tsx

View, BlurTargetView, VideoView, Image, Animated.View, BlurView, ReelControls, Text, Loader, Pressable, Feather, SafeAreaView, Avatar, LocationLine, Ionicons, Action, RepostButton, PlaybackProgress, Connections, PostOptions, Modal, CommentKeyboardView, FlatList, SendingPreview, RowsSkeleton, ManageComment, CommentHeart, GrowingTextInput, ReelSlide, ReelSkeleton, Animated.FlatList

- L263 `onTap={togglePlayback}`
- L264 `onDoubleTap={likeVideo}`
- L265 `onHold={startHold}`
- L266 `onRelease={endHold}`
- 288 Local L283 `onPress={() => { paused.set(false); void player.replaceAsync(reel.videoUri).catch(() => { Alert.alert('Playback unavailable', 'Check your connection and try again.'); }); }}`
- 289 Local L302 `onPress={onToggleMute}`
- 290 Local L312 `onPress={() => (inTab ? router.push('/explore') : router.back())}`
- 291 Local L326 `onPress={openCreator}`
- 293 Exercised L345 `onPress={onFollow}`
- 294 Local L386 `onPress={() => setSheet('details')}`
- 297 Exercised L415 `onPress={onLike}`
- 298 Exercised L424 `onPress={(e) => { e.stopPropagation(); showLikes(true); }}`
- 299 Exercised L437 `onPress={() => setSheet('comments')}`
- 300 Exercised L439 `onPress={() => act('repost')}`
- 301 Local L444 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: reel.creator.id, reelId: reel.id }, }) }`
- 302 Exercised L452 `onPress={() => act('share')}`
- 303 Exercised L458 `onPress={onSave}`
- 304 Local L464 `onPress={() => setOptionsOpen(true)}`
- L501 `onSave={onSave}`
- L503 `onClose={() => setOptionsOpen(false)}`
- L504 `onRemove={onDismiss}`
- 305 Local L510 `onRequestClose={() => setSheet(null)}`
- 306 Local L512 `onPress={() => setSheet(null)}`
- 307 Local L519 `onPress={() => setSheet(null)}`
- 338 Local L534 `onPress={openCreator}`
- 308 Exercised L603 `onPress={page.more}`
- L613 `onReply={() => { setReply(item); setDraft('@' + item.author.handle + ' '); commentInput.current?.focus(); }}`
- L619 `onChange={(saved) => { if (saved) page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c))); else { if (reply?.id === item.id) { setReply(null); setDraft(''); } void page.refresh(); request<{ data: Reel }>('/reels/' + reel.id) .then((r) => update({ comments: r.data.comments })) .catch(() => update({ comments: Math.max(0, reel.comments - 1) })); } }}`
- L634 `onToggle={() => heart(item)}`
- 310 Local L640 `onPress={() => { setReply(null); setDraft(''); }}`
- 311 Local L655 `onChangeText={(value) => { setCommentError(''); setDraft(value); }}`
- 313 Exercised L675 `onPress={submit}`
- 314 Exercised L713 `onPress={onPress}`
- L788 `onToggleMute={() => setMuted((value) => !value)}`
- L789 `onDismiss={() => { setRows((old) => old.filter((r) => r.id !== item.id)); setActiveIndex(Math.max(0, Math.min(index, reels.length - 2))); if (!inTab && reels.length <= 1) router.back(); }}`
- 315 Exercised L823 `onPress={page.refresh}`
- 316 Local L830 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- 317 Local L846 `onPress={() => (inTab ? router.navigate('/(tabs)') : router.back())}`
- L857 `onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}`
- L862 `onScroll={onScroll}`
- L866 `onMomentumScrollEnd={(event) => setActiveIndex( Math.max( 0, Math.min(reels.length - 1, Math.round(event.nativeEvent.contentOffset.y / height)), ), ) }`
- 318 Exercised L874 `onEndReached={() => { if (page.cursor && !page.loading && !page.error) void page.more(); }}`
- 319 Exercised L879 `onPress={page.more}`
- L898 `onViewableItemsChanged={onViewableItemsChanged}`

## src/components/sharePost.ts





## src/components/ui/ChatActions.tsx

Modal, View, Pressable, Text, Feather

- 332 Local L23 `onRequestClose={close}`
- 333 Local L25 `onPress={close}`
- 334 Exercised L60 `onPress={() => { close(); action.run(); }}`

## src/components/ui/CommentKeyboardView.tsx

View, KeyboardAvoidingView



## src/components/ui/CopyableText.tsx

View, Text, TextInput

- L89 `onPointerDown={ Platform.OS === 'web' ? (e) => { const p = e.nativeEvent; if (p.button === 0 && p.isPrimary) begin(p.pageX, p.pageY); else cancel(); } : undefined }`
- L98 `onPointerMove={ Platform.OS === 'web' ? (e) => move(e.nativeEvent.pageX, e.nativeEvent.pageY) : undefined }`
- L101 `onPointerUp={cancel}`
- L102 `onPointerLeave={cancel}`
- L103 `onPointerCancel={cancel}`
- L104 `onTouchStart={ Platform.OS !== 'web' ? (e) => { const p = e.nativeEvent; if (p.touches.length === 1) begin(p.pageX, p.pageY); else cancel(); } : undefined }`
- L113 `onTouchMove={ Platform.OS !== 'web' ? (e) => move(e.nativeEvent.pageX, e.nativeEvent.pageY) : undefined }`
- L116 `onTouchEnd={cancel}`
- L117 `onTouchCancel={cancel}`

## src/components/ui/GrowingTextInput.tsx

TextInput, View, Text



## src/components/ui/Loader.tsx

View, Animated.View



## src/components/ui/LocationLine.tsx

View, Feather, Text



## src/components/ui/PrimaryButton.tsx

AnimatedPressable, Loader, Text

- L31 `onPressIn={() => { // Reanimated shared values are intentionally mutable in event handlers. // eslint-disable-next-line react-hooks/immutability scale.value = withSpring(0.97, { damping: 16, stiffness: 260 }); }}`
- L36 `onPressOut={() => { // eslint-disable-next-line react-hooks/immutability scale.value = withSpring(1, { damping: 13, stiffness: 240 }); }}`
- 320 Local L40 `onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}`

## src/components/ui/ScreenHeader.tsx

View, Pressable, Feather, Text

- 321 Local L25 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`

## src/components/ui/SendingPreview.tsx

View, Text, Feather



## src/components/ui/Skeleton.tsx

Animated.View, View, Pulse, Block, Byline



## src/components/ui/SocialNotice.tsx

View, Pressable, Feather, Text

- 322 Local L114 `onPress={open}`
- 323 Local L137 `onPress={dismissNotice}`

## src/components/ui/SwipePhoto.tsx

GestureDetector, View, Animated.View, Image

- 324 Local L38 `Gesture.Pinch()`
- 325 Local L61 `Gesture.Pan()`
- 326 Local L99 `Gesture.Tap()`
- 327 Local L111 `Gesture.Simultaneous(pinch, pan, doubleTap)`
- L124 `onAccessibilityEscape={onClose}`
- L126 `onAccessibilityAction={onClose}`

## src/components/ui/ViewBadge.tsx

View, Feather, Text



## src/localization/captionDirection.ts





## src/localization/en.ts





## src/localization/index.ts





## src/localization/time.ts





## src/media/prepare.ts





## src/services/api/auth.api.ts





## src/services/api/chat.ts





## src/services/api/chatDrafts.ts





## src/services/api/client.ts





## src/services/api/commentQueue.ts





## src/services/api/devices.native.ts





## src/services/api/devices.ts





## src/services/api/home.api.ts





## src/services/api/identity.ts





## src/services/api/live.ts





## src/services/api/media.api.ts





## src/services/api/posts.api.ts





## src/services/api/preferences.api.ts





## src/services/api/presence.ts





## src/services/api/reactions.ts





## src/services/api/reels.api.ts





## src/services/api/screenCache.ts





## src/services/api/search.ts





## src/services/api/session.ts





## src/services/api/token.ts





## src/services/api/useStartup.ts





## src/services/api/users.api.ts





## src/store/publication.ts





## src/store/useSocialStore.ts





## src/theme/tokens.ts





## src/types/reel.ts





## src/types/social.ts




