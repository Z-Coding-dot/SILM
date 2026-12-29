# Source cross-reference

81 source files, 367 callback, link and gesture sites including forwarded props and layout events. These are source occurrences, not distinct user actions. See the integration matrix for behavior. Run node docs/audit.cjs --current from the repository root. 29 screens. 321 primary input, activation, pagination, link, close and gesture sites. See [audit definitions](backend-integration-final-report.md).

## app/(auth)/_layout.tsx

Stack



## app/(auth)/forgot-password.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, Text, AuthField, PrimaryButton

- 1 Local L62 `onChangeText={setContact}`
- 2 Exercised L70 `onPress={submit}`

## app/(auth)/index.tsx

SafeAreaView, ScrollView, View, Image, Text, Pressable, FontAwesome5, TextInput, Feather

- 3 Review L38 `onPress={() => open('google', profile)}`
- 4 Review L47 `onPress={() => open('apple', profile)}`
- 5 Local L53 `onPress={() => setSignup(!signup)}`
- 6 Local L64 `onChangeText={setName}`
- 7 Local L73 `onChangeText={setUsername}`
- 8 Local L75 `onPress={() => router.push('/terms')}`
- 9 Local L82 `onPress={() => accept(!accepted)}`
- 10 Local L100 `onPress={() => router.push('/(auth)/sign-in')}`
- 11 Local L108 `onPress={() => router.push('/(auth)/sign-up')}`
- 12 Local L118 `onPress={() => { setGuest(); router.replace('/(tabs)'); }}`

## app/(auth)/sign-in.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, AuthField, Pressable, Feather, Text, PrimaryButton

- L54 `onBack={() => { if (router.canGoBack()) router.back(); else router.replace('/(auth)'); }}`
- 13 Local L63 `onChangeText={setIdentifier}`
- 14 Local L70 `onChangeText={setPassword}`
- 15 Local L76 `onPress={() => setShowPassword((value) => !value)}`
- 16 Local L88 `onPress={() => router.push('/(auth)/forgot-password')}`
- 17 Exercised L96 `onPress={submit}`
- 18 Local L102 `onPress={() => router.push('/(auth)/sign-up')}`

## app/(auth)/sign-up.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, Text, AuthField, Pressable, Feather, PrimaryButton

- L78 `onBack={() => (router.canGoBack() ? router.back() : router.replace('/(auth)'))}`
- 19 Local L85 `onChangeText={setName}`
- 20 Exercised L96 `onChangeText={(value) => setUsername(value.replace(/^@/, ''))}`
- 21 Local L103 `onChangeText={setEmail}`
- 22 Local L111 `onChangeText={setPassword}`
- 23 Local L118 `onPress={() => setShowPassword((value) => !value)}`
- 24 Local L132 `onPress={() => setAccepted((value) => !value)}`
- 25 Local L143 `onPress={(event) => { event.stopPropagation(); router.push('/terms'); }}`
- 26 Local L153 `onPress={(event) => { event.stopPropagation(); router.push('/privacy'); }}`
- 27 Exercised L167 `onPress={submit}`
- 28 Local L172 `onPress={() => router.replace('/(auth)/sign-in')}`

## app/(auth)/verify.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, AuthField, TextInput, Text, PrimaryButton

- 29 Local L73 `onChangeText={setPassword}`
- 30 Local L80 `onChangeText={setConfirmation}`
- 31 Local L89 `onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}`
- 32 Exercised L104 `onPress={() => submit()}`
- 33 Exercised L116 `onPress={() => submit(true)}`

## app/(tabs)/_layout.tsx

Tabs, LiquidTabBar, Tabs.Screen



## app/(tabs)/create.tsx

VideoView, SafeAreaView, View, ScreenHeader, Pressable, Text, ScrollView, Feather, Avatar, TextInput, VideoPreview, Image, PhotoCrop, LocationPicker, PrimaryButton

- 34 Exercised L265 `onPress={publish}`
- 35 Local L290 `onPress={() => { setError(''); setContentType(item); }}`
- 36 Local L316 `onChangeText={setCaption}`
- 37 Local L344 `onPress={pick(chooseCover)}`
- 38 Local L358 `onPress={() => { setVideo(undefined); setCover(undefined); }}`
- 39 Local L370 `onPress={pick(chooseVideo)}`
- L393 `onRemove={() => setImages((old) => old.filter((a) => a.uri !== image.uri))}`
- 40 Local L399 `onPress={pick(chooseImage)}`
- L417 `onChange={setPlace}`
- 41 Local L432 `onPress={() => setAudience(item)}`
- 42 Exercised L462 `onPress={publish}`

## app/(tabs)/explore.tsx

SafeAreaView, View, Animated.ScrollView, Feather, TextInput, Pressable, Text, ReelPreview, Avatar, Image, Animated.View, ScreenHeader

- L48 `onScroll={scroll}`
- 43 Exercised L65 `onChangeText={(value) => { setQuery(value); setTopic(''); }}`
- 44 Review L77 `onPress={() => setQuery('')}`
- 45 Review L84 `onPress={() => more()}`
- 46 Exercised L92 `onPress={() => { setTopic(''); setQuery('#' + tag.name); }}`
- 47 Local L114 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } }) }`
- 48 Local L121 `onPress={() => router.navigate('/(tabs)/create')}`
- 49 Local L137 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 50 Local L144 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 51 Exercised L154 `onPress={() => toggleFollow(person.id)}`
- 52 Local L181 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 53 Exercised L225 `onPress={() => setTopic('')}`
- 54 Local L235 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 55 Exercised L283 `onPress={() => setTopic(item.title)}`
- 56 Local L300 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 57 Local L307 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- 58 Review L316 `onPress={() => toggleFollow(person.id)}`
- 59 Local L353 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 60 Review L366 `onPress={() => more(key)}`
- L374 `onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}`

## app/(tabs)/index.tsx

View, Image, Animated.Text, Pressable, Avatar, Text, Feather, PostOptions, Animated.View, Ionicons, RepostButton, PostCaption, CommentHeart, TextInput, SafeAreaView, KeyboardAvoidingView, Animated.ScrollView, RefreshControl, ScrollView, Story, ReelPreview, Post, HomeBrand

- 61 Local L120 `onPress={() => own && !hasStory ? router.push( useSocialStore.getState().isAuthenticated ? '/stories/create' : '/(auth)/sign-in', ) : router.push({ pathname: '/stories/[id]', params: { id: userId } }) }`
- 62 Local L139 `onPress={() => router.push( useSocialStore.getState().isAuthenticated ? '/stories/create' : '/(auth)/sign-in', ) }`
- L291 `onSave={onSave}`
- L292 `onClose={() => setOptionsOpen(false)}`
- 63 Local L297 `onPress={() => row.owned ? router.navigate('/(tabs)/profile') : router.push({ pathname: '/user/[id]', params: { id: post.author.id } }) }`
- 64 Review L319 `onPress={onFollow}`
- 65 Exercised L324 `onPress={onFollow}`
- 66 Local L333 `onPress={() => setOptionsOpen(true)}`
- 67 Local L346 `onPress={() => router.push({ pathname: '/post/image', params: { postId: post.id }, }) }`
- 68 Exercised L369 `onPress={like}`
- 69 Review L384 `onPress={() => setCommentsOpen((open) => !open)}`
- 70 Exercised L393 `onPress={() => change('repost', reposted)}`
- 71 Review L397 `onPress={() => options('share')}`
- 72 Exercised L408 `onPress={onSave}`
- 73 Local L424 `onPress={open}`
- L438 `onToggle={() => run(async () => { await request('/comments/' + entry.id + '/like', { method: entry.liked ? 'DELETE' : 'PUT', }); setEntries((old) => old.map((c) => (c.id === entry.id ? { ...c, liked: !c.liked } : c)), ); }) }`
- 74 Local L458 `onChangeText={setCommentDraft}`
- L464 `onFocus={() => setCommentsOpen(true)}`
- 75 Review L465 `onSubmitEditing={() => { const message = commentDraft.trim(); if (message) { onComment(message); } }}`
- 76 Exercised L476 `onPress={() => { onComment(commentDraft.trim()); }}`
- 77 Local L487 `onPress={() => setEmojiPickerOpen((open) => !open)}`
- 78 Local L499 `onPress={() => { setCommentDraft((draft) => '${draft}${emoji}'); setEmojiPickerOpen(false); }}`
- L546 `onScroll={onFeedScroll}`
- 79 Review L554 `onRefresh={refresh}`
- 80 Review L565 `onPress={media.refresh}`
- 81 Local L575 `onPress={() => stories.length ? router.push({ pathname: '/stories/[id]', params: { id: stories[0].id } }) : router.push(signed ? '/stories/create' : '/(auth)/sign-in') }`
- 82 Review L614 `onPress={media.storyPage.more}`
- 83 Local L623 `onPress={() => router.navigate('/(tabs)/reels')}`
- 84 Local L637 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 85 Review L643 `onPress={media.reelPage.more}`
- 86 Local L649 `onPress={() => router.navigate(signed ? '/(tabs)/create' : '/(auth)/sign-in')}`
- 87 Exercised L667 `onPress={() => item === 'Following' && !signed ? router.push('/(auth)/sign-in') : setFilter(item) }`
- 88 Local L682 `onPress={() => router.push('/(auth)/sign-in')}`
- 89 Exercised L705 `onPress={feed.more}`
- 90 Local L716 `onPress={() => router.push('/explore')}`
- 91 Local L737 `onPress={() => router.push('/explore')}`
- 92 Local L744 `onPress={() => router.push(signed ? '/messages' : '/(auth)/sign-in')}`

## app/(tabs)/notifications.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Text, Pressable, Feather, Avatar

- 93 Exercised L119 `onPress={() => markRead()}`
- 94 Exercised L135 `onPress={() => markRead(n)}`
- 95 Exercised L166 `onPress={() => follow(n)}`
- 96 Exercised L182 `onPress={() => resolve(n, label === 'Accept')}`
- 97 Exercised L192 `onPress={() => remove(n)}`
- 98 Review L204 `onPress={ page.error === 'Sign in to continue.' ? () => router.push('/(auth)/sign-in') : page.more }`

## app/(tabs)/profile.tsx

SafeAreaView, View, Text, Pressable, ScreenHeader, Feather, ScrollView, Image, Avatar, Connections

- 99 Local L73 `onPress={() => router.push('/(auth)/sign-in')}`
- 100 Local L85 `onPress={() => router.push('/settings')}`
- 101 Local L108 `onPress={() => router.push('/profile/edit')}`
- 102 Local L112 `onPress={() => router.push('/settings')}`
- 103 Exercised L134 `onPress={() => open('followers')}`
- 104 Review L139 `onPress={() => open('following')}`
- 105 Review L145 `onPress={() => reload((v) => v + 1)}`
- 106 Exercised L150 `onPress={() => open('follow-requests')}`
- 107 Exercised L153 `onPress={() => open('blocks')}`
- 108 Exercised L181 `onPress={() => setTab(item)}`
- 109 Review L194 `onPress={clips.more}`
- 110 Review L201 `onPress={more}`
- 111 Local L212 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 112 Local L227 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 113 Local L262 `onPress={() => router.navigate('/(tabs)/create')}`
- 114 Review L269 `onPress={clips.more}`
- 115 Review L275 `onPress={more}`

## app/(tabs)/reels.tsx

ReelsScreen



## app/+html.tsx

html, head, meta, ScrollViewStyleReset, style, body



## app/+not-found.tsx

Stack.Screen, View, Text, Link

- 116 Local L13 `href="/"`

## app/_layout.tsx

GestureHandlerRootView, ThemeProvider, Stack, Stack.Screen



## app/about.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Image, Text, Feather



## app/help.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Feather, Text



## app/index.tsx

Redirect, View, Animated.View, Image, Text, PrimaryButton

- 117 Local L68 `href={isGuest || isAuthenticated ? '/(tabs)' : onboarded ? '/(auth)' : '/onboarding'}`
- 118 Exercised L91 `onPress={() => { setLoadDelayed(false); setAttempt((n) => n + 1); if (!hydrated) void useSocialStore.persist.rehydrate(); }}`

## app/messages/[id].tsx

Pressable, Image, Text, View, Feather, SafeAreaView, KeyboardAvoidingView, Avatar, ScrollView, ReelAttachment, ChatPhoto, TextInput, Modal

- 119 Local L31 `onPress={onOpen}`
- L36 `onLoad={({ source }) => { if (source.width && source.height) setRatio(source.width / source.height); }}`
- 120 Local L51 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id } })}`
- 121 Local L93 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))}`
- 122 Review L98 `onPress={chat.retry}`
- 123 Local L135 `onPress={() => router.back()}`
- 124 Local L143 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}`
- 125 Local L163 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}`
- L174 `onLayout={showLatest}`
- L175 `onContentSizeChange={messages.length <= 40 ? showLatest : undefined}`
- 126 Review L184 `onPress={history.refresh}`
- 127 Review L190 `onPress={history.more}`
- 128 Local L205 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: message.post_id! } }) }`
- L214 `onOpen={() => setOpenPhoto(a.url)}`
- 129 Local L242 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- 130 Local L258 `onPress={() => setReplying(false)}`
- 131 Review L267 `onPress={() => { chat.retry(); void history.refresh(); }}`
- 132 Local L276 `onPress={() => chat.setPhoto(undefined)}`
- 133 Exercised L285 `onPress={() => attachPhoto().catch(() => chat.setError('Could not open photos.'))}`
- 134 Exercised L294 `onChangeText={chat.change}`
- 135 Review L300 `onSubmitEditing={send}`
- 136 Exercised L305 `onPress={send}`
- 137 Local L313 `onRequestClose={() => setOpenPhoto(null)}`
- 138 Local L318 `onPress={() => setOpenPhoto(null)}`

## app/messages/index.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Feather, TextInput, Text, Pressable, Avatar

- 139 Exercised L57 `onChangeText={setQuery}`
- 140 Local L78 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}`
- 141 Review L95 `onPress={inbox.refresh}`
- 142 Local L105 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}`
- 143 Exercised L126 `onPress={(e) => { e.stopPropagation(); void archive(id); }}`
- 144 Review L138 `onPress={inbox.more}`

## app/onboarding.tsx

SafeAreaView, ScrollView, View, Image, Text, Feather, PrimaryButton, Pressable

- 145 Local L90 `onPress={() => start(true)}`
- 146 Local L93 `onPress={() => start(false)}`

## app/post/[id].tsx

SafeAreaView, Pressable, Text, KeyboardAvoidingView, View, Feather, PostOptions, ScrollView, Avatar, Image, PostCaption, Connections, ManageComment, CommentHeart, TextInput

- 147 Local L80 `onPress={back}`
- 148 Review L84 `onPress={() => retry((x) => x + 1)}`
- 149 Local L177 `onPress={back}`
- 150 Local L184 `onPress={() => setOptionsOpen(true)}`
- L195 `onSave={() => act('bookmark')}`
- L196 `onClose={() => setOptionsOpen(false)}`
- L197 `onDeleted={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- 151 Local L209 `onPress={() => row.owned ? router.navigate('/(tabs)/profile') : router.push({ pathname: '/user/[id]', params: { id: post.author.id } }) }`
- 152 Local L228 `onPress={() => router.push({ pathname: '/post/image', params: { postId: post.id }, }) }`
- 153 Exercised L246 `onPress={() => showLikes(true)}`
- L263 `onChange={(saved) => { if (saved) page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c))); else { if (parent === comment.id) { setParent(null); setDraft(''); } void page.refresh(); retry((v) => v + 1); } }}`
- 154 Local L283 `onPress={() => { setParent(comment.id); setDraft('@${comment.author.handle} '); inputRef.current?.focus(); }}`
- L296 `onToggle={() => run(async () => { await request('/comments/' + comment.id + '/like', { method: comment.liked ? 'DELETE' : 'PUT', }); page.setRows((old) => old.map((x) => (x.id === comment.id ? { ...x, liked: !x.liked } : x)), ); }) }`
- 155 Review L318 `onPress={page.more}`
- 156 Local L325 `onPress={() => { setParent(null); setDraft(''); }}`
- 157 Local L338 `onChangeText={setDraft}`
- 158 Local L348 `onPress={() => setEmojiPickerOpen((open) => !open)}`
- 159 Exercised L355 `onPress={submit}`
- 160 Local L368 `onPress={() => { setDraft((value) => '${value}${emoji}'); setEmojiPickerOpen(false); }}`

## app/post/image.tsx

GestureDetector, Animated.View, Image, View, Pressable, Text, FlatList, ZoomImage, Feather

- 161 Local L19 `Gesture.Pinch()`
- 162 Local L26 `Gesture.Pan()`
- 163 Local L38 `Gesture.Tap()`
- 164 Local L51 `Gesture.Simultaneous(pinch, pan, doubleTap)`
- 165 Exercised L108 `onPress={() => setRetry((x) => x + 1)}`
- 166 Local L131 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`

## app/privacy.tsx

View, Text, Switch, SafeAreaView, ScreenHeader, ScrollView, Feather, Pressable, PrivacyToggle

- 167 Exercised L32 `onValueChange={(value) => account.save(field, value)}`
- 168 Exercised L54 `onPress={account.retry}`

## app/profile/edit.tsx

SafeAreaView, KeyboardAvoidingView, View, Pressable, Feather, Text, ScrollView, PrimaryButton, Avatar, TextInput

- 169 Local L138 `onPress={close}`
- 170 Exercised L144 `onPress={save}`
- 171 Exercised L161 `onPress={() => { setPhase('loading'); setAttempt((n) => n + 1); }}`
- 172 Local L168 `onPress={() => router.push('/(auth)/sign-in')}`
- 173 Local L191 `onPress={pickAvatar}`
- 174 Local L196 `onPress={pickAvatar}`
- 175 Local L206 `onChangeText={setName}`
- 176 Local L218 `onChangeText={(value) => setUsername(value.replace(/^@/, ''))}`
- 177 Local L229 `onChangeText={setBio}`
- 178 Exercised L242 `onPress={save}`

## app/reels/[id].tsx

ReelsScreen



## app/saved.tsx

SafeAreaView, ScreenHeader, ScrollView, Pressable, Image, View, Text, Feather

- 179 Local L22 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 180 Exercised L42 `onPress={error === 'Sign in to continue.' ? () => router.push('/(auth)/sign-in') : more}`

## app/settings.tsx

Row, View, Feather, Text, SafeAreaView, ScreenHeader, ScrollView, SettingsRow, Pressable, Switch, Modal, PrimaryButton, TextInput

- 181 Local L43 `onPress={onPress}`
- 182 Local L109 `onPress={() => router.push('/profile/edit')}`
- 183 Local L115 `onPress={() => router.push('/privacy')}`
- 184 Local L121 `onPress={() => router.push('/saved')}`
- 185 Local L127 `onPress={() => router.push('/(auth)/forgot-password')}`
- 186 Review L132 `onPress={() => identity.open('google')}`
- 187 Review L137 `onPress={() => identity.open('apple')}`
- 188 Exercised L146 `onPress={account.retry}`
- 189 Exercised L164 `onValueChange={(value) => account.save('pushNotifications', value)}`
- 190 Exercised L180 `onValueChange={(value) => account.save('emailUpdates', value)}`
- 191 Local L191 `onPress={() => setAppearanceOpen(true)}`
- 192 Local L197 `onPress={() => setLanguageOpen(true)}`
- 193 Local L206 `onPress={() => router.push('/about')}`
- 194 Local L212 `onPress={() => router.push('/help')}`
- 195 Local L218 `onPress={() => router.push('/terms')}`
- 196 Local L224 `onPress={() => router.push('/privacy')}`
- 197 Local L228 `onPress={() => { setLogoutError(''); remove(false); setLogoutOpen(true); }}`
- 198 Local L240 `onPress={() => { setPassword(''); setLogoutError(''); remove(true); setLogoutOpen(true); }}`
- 199 Local L256 `onRequestClose={() => setLanguageOpen(false)}`
- 200 Local L264 `onPress={() => setLanguageOpen(false)}`
- 201 Local L274 `onRequestClose={() => { if (!leaving) { setPassword(''); setLogoutOpen(false); } }}`
- 202 Local L310 `onChangeText={setPassword}`
- 203 Exercised L330 `onPress={logout}`
- 204 Local L335 `onPress={() => { setPassword(''); setLogoutOpen(false); }}`
- 205 Local L350 `onRequestClose={() => setAppearanceOpen(false)}`
- 206 Local L364 `onPress={() => { setAppearance(mode); setAppearanceOpen(false); }}`
- 207 Local L378 `onPress={() => setAppearanceOpen(false)}`

## app/stories/[id].tsx

VideoView, Story, SafeAreaView, Pressable, Feather, Text, GestureDetector, View, StatusBar, StoryVideo, Image, KeyboardAvoidingView, PlaybackProgress, Avatar, TextInput, Ionicons

- L61 `onFirstFrameRender={ready}`
- 208 Local L234 `Gesture.Pan()`
- 209 Local L247 `onPress={close}`
- 210 Review L250 `onPress={reset}`
- L269 `onLoad={() => setReady(true)}`
- L270 `onError={failed}`
- 211 Local L306 `onPress={close}`
- 212 Local L314 `onPress={() => setReplying(false)}`
- 213 Review L320 `onPress={retreat}`
- 214 Review L325 `onPress={advance}`
- 215 Review L333 `onPress={reset}`
- 216 Local L339 `onPress={() => setConfirm(false)}`
- 217 Exercised L342 `onPress={() => act('delete')}`
- 218 Local L353 `onPress={() => setConfirm(true)}`
- 219 Local L365 `onChangeText={setDraft}`
- 220 Review L371 `onSubmitEditing={submit}`
- 221 Exercised L376 `onPress={submit}`
- 222 Local L385 `onPress={() => setReplying(true)}`
- 223 Exercised L399 `onPress={() => act('like')}`

## app/stories/create.tsx

VideoView, SafeAreaView, View, Pressable, Feather, Text, Preview, Image, TextInput, PrimaryButton

- 224 Local L134 `onPress={close}`
- 225 Exercised L153 `onPress={() => pick()}`
- 226 Exercised L159 `onPress={() => pick()}`
- 227 Exercised L175 `onPress={() => pick(true)}`
- 228 Local L183 `onChangeText={setCaption}`
- 229 Exercised L197 `onPress={share}`

## app/terms.tsx

SafeAreaView, ScreenHeader, ScrollView, Text



## app/user/[id].tsx

SafeAreaView, Text, Redirect, View, Pressable, Feather, ScrollView, Image, Avatar, Connections

- 230 Local L82 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- 231 Review L86 `onPress={() => reload((x) => x + 1)}`
- 232 Local L92 `href="/(tabs)/profile"`
- 233 Local L122 `onPress={() => router.back()}`
- 234 Local L129 `onPress={message}`
- 235 Exercised L155 `onPress={() => (signed ? open('followers') : router.push('/(auth)/sign-in'))}`
- 236 Review L163 `onPress={() => (signed ? open('following') : router.push('/(auth)/sign-in'))}`
- 237 Exercised L183 `onPress={() => change()}`
- 238 Local L190 `onPress={message}`
- 239 Local L196 `onPress={() => { setMenu(!menu); ask(false); }}`
- 240 Local L208 `onPress={() => router.push('/settings')}`
- 241 Exercised L213 `onPress={() => (confirm ? change(true) : ask(true))}`
- 242 Exercised L220 `onPress={reportUser}`
- 243 Local L232 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- 244 Review L250 `onPress={feed.more}`
- 245 Review L256 `onPress={feed.more}`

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

Modal, SafeAreaView, View, Text, ScrollView, Pressable, Avatar

- 247 Local L42 `onRequestClose={close}`
- 248 Local L48 `onPress={close}`
- 249 Local L61 `onPress={() => { close(); router.push({ pathname: '/user/[id]', params: { id: person.id } }); }}`
- 250 Exercised L73 `onPress={() => change(person.id, true)}`
- 251 Exercised L78 `onPress={() => change(person.id)}`
- 252 Review L87 `onPress={page.more}`
- 253 Review L91 `onPress={page.more}`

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

View, TextInput, Text

- 262 Local L52 `onChangeText={setDraft}`
- 263 Local L63 `onPress={() => { setDraft(item.body); setMode('edit'); }}`
- 264 Local L70 `onPress={() => setMode('delete')}`
- 265 Exercised L79 `onPress={save}`
- 266 Local L86 `onPress={() => { setMode('view'); setError(''); }}`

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

Text, Pressable, Modal, SafeAreaView, View, Avatar, Feather, ScrollView

- 271 Local L32 `onPress={() => setOpen(true)}`
- 272 Local L38 `onRequestClose={close}`
- 273 Local L53 `onPress={close}`

## src/components/PostOptions.tsx

Modal, KeyboardAvoidingView, Animated.View, Pressable, View, Image, Text, Feather, ScrollView, TextInput

- 274 Local L147 `onRequestClose={close}`
- L148 `onDismiss={runAction}`
- 275 Local L158 `onPress={close}`
- 276 Local L181 `onPress={close}`
- 277 Exercised L193 `onPress={() => (inline ? run() : choose(run))}`
- 278 Local L211 `onChangeText={setDraft}`
- 279 Exercised L241 `onPress={confirm}`
- 280 Local L258 `onPress={() => setMode('menu')}`

## src/components/RepostButton.tsx

Pressable, Animated.View, Feather

- 281 Exercised L39 `onPress={() => { if (!active) { progress.set(0.3); progress.set(withSpring(1, { damping: 12, stiffness: 180 })); } onPress(); }}`

## src/components/auth/AuthFrame.tsx

View, Pressable, Feather, Image, Text, TextInput

- 282 Local L35 `onPress={handleBack}`
- 283 Local L87 `onChangeText={onChangeText}`

## src/components/navigation/LiquidTabBar.tsx

View, Pressable, Animated.View, ReelsIcon, Feather, GlassView, BlurView, TabItem

- 284 Local L119 `onPress={() => { showTabBar(); Haptics.selectionAsync(); // Reanimated shared values are intentionally mutable in event handlers. // eslint-disable-next-line react-hooks/immutability scale.value = withSequence( withSpring(0.9, { damping: 14 }), withSpring(1, { damping: 15 }), ); navigateToTab(route.key); }}`

## src/components/navigation/metrics.ts





## src/components/navigation/scrollVisibility.ts





## src/components/reels/ReelControls.tsx

Pressable

- L34 `onLayout={(event) => { width.current = event.nativeEvent.layout.width; }}`
- L39 `onTouchStart={({ nativeEvent }) => { startY.current = nativeEvent.pageY; moved.current = false; }}`
- L43 `onTouchMove={({ nativeEvent }) => { if (Math.abs(nativeEvent.pageY - startY.current) > 10) moved.current = true; }}`
- 285 Local L46 `onLongPress={(event) => { if (moved.current) return; holding.current = true; onHold(event.nativeEvent.locationX < width.current / 2); }}`
- L51 `onPressOut={() => { if (!holding.current) return; holding.current = false; onRelease(); }}`
- 286 Review L56 `onPress={() => { if (moved.current) return; if (pending.current !== null) { clearTimeout(pending.current); pending.current = null; onDoubleTap(); return; } pending.current = setTimeout(() => { pending.current = null; onTap(); }, 240); }}`

## src/components/reels/ReelPreview.tsx

Pressable, Image, View, Feather, Text

- 287 Local L21 `onPress={onPress}`

## src/components/reels/ReelsScreen.tsx

View, BlurTargetView, VideoView, Animated.View, BlurView, ReelControls, Text, ActivityIndicator, Pressable, Feather, SafeAreaView, Avatar, ScrollView, Ionicons, Action, RepostButton, PlaybackProgress, Connections, PostOptions, Modal, KeyboardAvoidingView, FlatList, ManageComment, CommentHeart, TextInput, ReelSlide, Animated.FlatList

- L240 `onTap={togglePlayback}`
- L241 `onDoubleTap={likeVideo}`
- L242 `onHold={startHold}`
- L243 `onRelease={endHold}`
- 288 Local L258 `onPress={() => { paused.set(false); void player.replaceAsync(reel.videoUri).catch(() => { Alert.alert('Playback unavailable', 'Check your connection and try again.'); }); }}`
- 289 Local L277 `onPress={onToggleMute}`
- 290 Local L286 `onPress={() => (inTab ? router.push('/explore') : router.back())}`
- 291 Local L299 `onPress={() => reel.owned ? router.navigate('/(tabs)/profile') : router.push({ pathname: '/user/[id]', params: { id: reel.creator.id } }) }`
- 292 Local L309 `onPress={() => reel.owned ? router.navigate('/(tabs)/profile') : router.push({ pathname: '/user/[id]', params: { id: reel.creator.id } }) }`
- 293 Exercised L325 `onPress={onFollow}`
- 294 Local L345 `onPress={toggleDescription}`
- 295 Local L355 `onPress={toggleDescription}`
- 296 Local L368 `onPress={toggleDescription}`
- 297 Exercised L395 `onPress={() => { onLike(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // Reanimated shared values are intentionally mutable in press handlers. // eslint-disable-next-line react-hooks/immutability likeScale.value = withSequence( withSpring(1.35, { damping: 7 }), withSpring(1, { damping: 11 }), ); }}`
- 298 Review L415 `onPress={(e) => { e.stopPropagation(); showLikes(true); }}`
- 299 Exercised L428 `onPress={() => setSheetOpen(true)}`
- 300 Exercised L430 `onPress={() => act('repost')}`
- 301 Local L435 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: reel.creator.id, reelId: reel.id }, }) }`
- 302 Review L443 `onPress={() => act('share')}`
- 303 Exercised L449 `onPress={onSave}`
- 304 Local L455 `onPress={() => setOptionsOpen(true)}`
- L492 `onSave={onSave}`
- L494 `onClose={() => setOptionsOpen(false)}`
- L495 `onRemove={onDismiss}`
- 305 Local L501 `onRequestClose={() => setSheetOpen(false)}`
- 306 Local L503 `onPress={() => setSheetOpen(false)}`
- 307 Local L511 `onPress={() => setSheetOpen(false)}`
- 308 Review L528 `onPress={page.more}`
- L544 `onChange={(saved) => { if (saved) page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c))); else { if (reply?.id === item.id) { setReply(null); setDraft(''); } void page.refresh(); request<{ data: Reel }>('/reels/' + reel.id) .then((r) => update({ comments: r.data.comments })) .catch(() => update({ comments: Math.max(0, reel.comments - 1) })); } }}`
- 309 Local L560 `onPress={() => { setReply(item); setDraft('@' + item.author.handle + ' '); }}`
- L568 `onToggle={() => heart(item)}`
- 310 Local L574 `onPress={() => { setReply(null); setDraft(''); }}`
- 311 Local L585 `onChangeText={setDraft}`
- 312 Review L592 `onSubmitEditing={submit}`
- 313 Exercised L597 `onPress={submit}`
- 314 Exercised L629 `onPress={onPress}`
- L704 `onToggleMute={() => setMuted((value) => !value)}`
- L705 `onDismiss={() => { setRows((old) => old.filter((r) => r.id !== item.id)); setActiveIndex(Math.max(0, Math.min(index, reels.length - 2))); if (!inTab && reels.length <= 1) router.back(); }}`
- 315 Review L737 `onPress={page.refresh}`
- 316 Local L740 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- 317 Local L753 `onPress={() => (inTab ? router.navigate('/(tabs)') : router.back())}`
- L764 `onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}`
- L769 `onScroll={onScroll}`
- L773 `onMomentumScrollEnd={(event) => setActiveIndex( Math.max( 0, Math.min(reels.length - 1, Math.round(event.nativeEvent.contentOffset.y / height)), ), ) }`
- 318 Review L781 `onEndReached={() => { if (page.cursor && !page.loading && !page.error) void page.more(); }}`
- 319 Review L786 `onPress={page.more}`
- L805 `onViewableItemsChanged={onViewableItemsChanged}`

## src/components/sharePost.ts





## src/components/ui/PrimaryButton.tsx

AnimatedPressable, Text

- L28 `onPressIn={() => { // Reanimated shared values are intentionally mutable in event handlers. // eslint-disable-next-line react-hooks/immutability scale.value = withSpring(0.97, { damping: 16, stiffness: 260 }); }}`
- L33 `onPressOut={() => { // eslint-disable-next-line react-hooks/immutability scale.value = withSpring(1, { damping: 13, stiffness: 240 }); }}`
- 320 Local L37 `onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}`

## src/components/ui/ScreenHeader.tsx

View, Pressable, Feather, Text

- 321 Local L25 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`

## src/localization/en.ts





## src/localization/index.ts





## src/media/prepare.ts





## src/services/api/auth.api.ts





## src/services/api/chat.ts





## src/services/api/client.ts





## src/services/api/devices.native.ts





## src/services/api/devices.ts





## src/services/api/home.api.ts





## src/services/api/identity.ts





## src/services/api/live.ts





## src/services/api/media.api.ts





## src/services/api/posts.api.ts





## src/services/api/preferences.api.ts





## src/services/api/reels.api.ts





## src/services/api/search.ts





## src/services/api/session.ts





## src/services/api/token.ts





## src/services/api/useStartup.ts





## src/services/api/users.api.ts





## src/store/useSocialStore.ts





## src/theme/tokens.ts





## src/types/reel.ts





## src/types/social.ts




