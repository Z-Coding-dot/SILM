# Source cross-reference

66 source files, 274 callback, link and gesture sites including forwarded props and layout events. These are source occurrences, not distinct user actions. See the integration matrix for behavior. Run node docs/audit.cjs from the repository root.

## app/(auth)/_layout.tsx

Stack



## app/(auth)/forgot-password.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, Text, AuthField, PrimaryButton

- L47 `onChangeText={setContact}`
- L52 `onPress={submit}`

## app/(auth)/index.tsx

SafeAreaView, ScrollView, View, Image, Text, Pressable, FontAwesome5, Feather

- L31 `onPress={() => setNotice('Google sign-in is unavailable. Please continue with email.')}`
- L39 `onPress={() => setNotice('Apple sign-in is unavailable. Please continue with email.')}`
- L57 `onPress={() => router.push('/(auth)/sign-in')}`
- L65 `onPress={() => router.push('/(auth)/sign-up')}`
- L75 `onPress={() => { setGuest(); router.replace('/(tabs)'); }}`

## app/(auth)/sign-in.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, AuthField, Pressable, Feather, Text, PrimaryButton

- L39 `onBack={() => { if (router.canGoBack()) router.back(); else router.replace('/(auth)'); }}`
- L48 `onChangeText={setIdentifier}`
- L55 `onChangeText={setPassword}`
- L61 `onPress={() => setShowPassword((value) => !value)}`
- L73 `onPress={() => router.push('/(auth)/forgot-password')}`
- L78 `onPress={submit}`
- L82 `onPress={() => router.push('/(auth)/sign-up')}`

## app/(auth)/sign-up.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, Text, AuthField, Pressable, Feather, PrimaryButton

- L48 `onBack={() => (router.canGoBack() ? router.back() : router.replace('/(auth)'))}`
- L55 `onChangeText={setName}`
- L66 `onChangeText={(value) => setUsername(value.replace(/^@/, ''))}`
- L73 `onChangeText={setEmail}`
- L81 `onChangeText={setPassword}`
- L88 `onPress={() => setShowPassword((value) => !value)}`
- L102 `onPress={() => setAccepted((value) => !value)}`
- L112 `onPress={() => router.push('/terms')}`
- L116 `onPress={() => router.push('/privacy')}`
- L122 `onPress={submit}`
- L125 `onPress={() => router.replace('/(auth)/sign-in')}`

## app/(auth)/verify.tsx

SafeAreaView, KeyboardAvoidingView, ScrollView, AuthFrame, View, TextInput, Text, PrimaryButton

- L36 `onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}`
- L47 `onPress={submit}`
- L55 `onPress={() => setError('A new mock code is ready. Enter any 6 digits.')}`

## app/(tabs)/_layout.tsx

Tabs, LiquidTabBar, Tabs.Screen



## app/(tabs)/create.tsx

VideoView, SafeAreaView, View, ScreenHeader, Pressable, Text, ScrollView, Feather, Avatar, TextInput, VideoPreview, Image, PhotoCrop, LocationPicker, PrimaryButton

- L186 `onPress={publish}`
- L204 `onPress={() => setContentType(item)}`
- L227 `onChangeText={setCaption}`
- L255 `onPress={chooseCover}`
- L269 `onPress={() => { setVideo(undefined); setCover(undefined); }}`
- L279 `onPress={chooseVideo}`
- L295 `onRemove={() => setImage(undefined)}`
- L298 `onPress={chooseImage}`
- L312 `onChange={setPlace}`
- L327 `onPress={() => setAudience(item)}`
- L351 `onPress={publish}`

## app/(tabs)/explore.tsx

SafeAreaView, View, Animated.ScrollView, Feather, TextInput, Pressable, Text, ReelPreview, Avatar, Image, Animated.View, ScreenHeader

- L92 `onScroll={scroll}`
- L108 `onChangeText={(value) => { setQuery(value); setTopic(''); }}`
- L119 `onPress={() => setQuery('')}`
- L138 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } }) }`
- L145 `onPress={() => router.navigate('/(tabs)/create')}`
- L161 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- L168 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- L180 `onPress={() => toggleFollow(person.id)}`
- L198 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- L234 `onPress={() => setTopic('')}`
- L244 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- L288 `onPress={() => setTopic(item.title)}`
- L305 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- L312 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } }) }`
- L323 `onPress={() => toggleFollow(person.id)}`
- L348 `onLayout={(event) => setHeaderHeight(event.nativeEvent.layout.height)}`

## app/(tabs)/index.tsx

View, Image, Animated.Text, Pressable, Avatar, Feather, Text, PostOptions, Animated.View, Ionicons, RepostButton, PostCaption, CommentHeart, TextInput, SafeAreaView, KeyboardAvoidingView, Animated.ScrollView, RefreshControl, ScrollView, Story, ReelPreview, Post, HomeBrand

- L117 `onPress={() => own && !hasStory ? router.push('/stories/create') : router.push({ pathname: '/stories/[id]', params: { id: userId } }) }`
- L129 `onPress={() => router.push('/stories/create')}`
- L207 `onSave={onSave}`
- L208 `onClose={() => setOptionsOpen(false)}`
- L212 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: post.author.id } })}`
- L230 `onPress={onFollow}`
- L238 `onPress={() => setOptionsOpen(true)}`
- L250 `onPress={() => router.push({ pathname: '/post/image', params: { uri: post.image, images: JSON.stringify([post.image]) }, }) }`
- L272 `onPress={like}`
- L287 `onPress={() => setCommentsOpen((open) => !open)}`
- L296 `onPress={() => togglePostRepost(post.id)}`
- L300 `onPress={() => sharePost(post)}`
- L311 `onPress={onSave}`
- L327 `onPress={() => setCommentsOpen((open) => !open)}`
- L351 `onChangeText={setCommentDraft}`
- L357 `onFocus={() => setCommentsOpen(true)}`
- L358 `onSubmitEditing={() => { const message = commentDraft.trim(); if (message) { onComment(message); setCommentDraft(''); } }}`
- L370 `onPress={() => { onComment(commentDraft.trim()); setCommentDraft(''); }}`
- L382 `onPress={() => setEmojiPickerOpen((open) => !open)}`
- L394 `onPress={() => { setCommentDraft((draft) => '${draft}${emoji}'); setEmojiPickerOpen(false); }}`
- L454 `onScroll={onFeedScroll}`
- L462 `onRefresh={refresh}`
- L478 `onPress={() => router.push({ pathname: '/stories/[id]', params: { id: stories.find((story) => story.id !== 'you')?.id ?? 'you' }, }) }`
- L520 `onPress={() => router.navigate('/(tabs)/reels')}`
- L534 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- L539 `onPress={() => router.navigate('/(tabs)/create')}`
- L556 `onPress={() => setFilter(item)}`
- L569 `onPress={() => useSocialStore.getState().setPostInterest(hidden[0], 'clear')}`
- L583 `onComment={(message) => addComment(post.id, message)}`
- L584 `onLike={() => toggleLike(post.id)}`
- L585 `onSave={() => toggleSave(post.id)}`
- L586 `onFollow={() => toggleFollow(post.author.id)}`
- L596 `onPress={() => router.push('/explore')}`
- L616 `onPress={() => router.push('/explore')}`
- L623 `onPress={() => router.push('/messages')}`

## app/(tabs)/notifications.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Text, Pressable, Feather, Avatar

- L38 `onPress={markRead}`
- L48 `onPress={() => { markNotificationRead(notification.id); if ( notification.postId || notification.kind === 'like' || notification.kind === 'comment' ) { router.push({ pathname: '/post/[id]', params: { id: notification.postId ?? 'p1' }, }); } else if ( notification.kind === 'story' && stories.some((story) => story.id === notification.user.id) ) { router.push({ pathname: '/stories/[id]', params: { id: notification.user.id } }); } else { router.push({ pathname: '/user/[id]', params: { id: notification.user.id } }); } }}`
- L85 `onPress={(event) => { event.stopPropagation(); toggleFollow(notification.user.id); }}`

## app/(tabs)/profile.tsx

SafeAreaView, View, ScreenHeader, Pressable, Feather, ScrollView, Image, Text, Avatar

- L40 `onPress={() => router.push('/settings')}`
- L63 `onPress={() => router.push('/profile/edit')}`
- L67 `onPress={() => router.push('/settings')}`
- L101 `onPress={() => setTab(item)}`
- L120 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- L135 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`
- L166 `onPress={() => router.navigate('/(tabs)/create')}`

## app/(tabs)/reels.tsx

ReelsScreen



## app/+html.tsx

html, head, meta, ScrollViewStyleReset, style, body



## app/+not-found.tsx

Stack.Screen, View, Text, Link

- L13 `href="/"`

## app/_layout.tsx

GestureHandlerRootView, ThemeProvider, Stack, Stack.Screen



## app/about.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Image, Text, Feather



## app/help.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Feather, Text



## app/index.tsx

Redirect, View, Animated.View, Image, Text, PrimaryButton

- L66 `href={isGuest || isAuthenticated ? '/(tabs)' : onboarded ? '/(auth)' : '/onboarding'}`
- L89 `onPress={() => { setLoadDelayed(false); setAttempt((n) => n + 1); void useSocialStore.persist.rehydrate(); }}`

## app/messages/[id].tsx

Pressable, Image, Text, View, Feather, Redirect, SafeAreaView, KeyboardAvoidingView, Avatar, ScrollView, ReelAttachment, ChatPhoto, TextInput, Modal

- L32 `onPress={onOpen}`
- L37 `onLoad={({ source }) => { if (source.width && source.height) setRatio(source.width / source.height); }}`
- L52 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id } })}`
- L98 `href="/messages"`
- L134 `onPress={() => router.back()}`
- L142 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}`
- L152 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}`
- L163 `onLayout={showLatest}`
- L164 `onContentSizeChange={showLatest}`
- L178 `onOpen={() => setOpenPhoto(message.image ?? null)}`
- L202 `onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}`
- L215 `onPress={() => setReplying(false)}`
- L222 `onPress={attachPhoto}`
- L228 `onChangeText={setDraft}`
- L234 `onSubmitEditing={send}`
- L239 `onPress={send}`
- L247 `onRequestClose={() => setOpenPhoto(null)}`
- L252 `onPress={() => setOpenPhoto(null)}`

## app/messages/index.tsx

SafeAreaView, ScreenHeader, ScrollView, View, Feather, TextInput, Text, Pressable, Avatar

- L39 `onChangeText={setQuery}`
- L59 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}`
- L79 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}`

## app/onboarding.tsx

SafeAreaView, ScrollView, View, Image, Text, Feather, PrimaryButton, Pressable

- L90 `onPress={() => start(true)}`
- L93 `onPress={() => start(false)}`

## app/post/[id].tsx

SafeAreaView, Text, KeyboardAvoidingView, View, Pressable, Feather, PostOptions, ScrollView, Avatar, Image, PostCaption, CommentHeart, TextInput

- L60 `onPress={() => router.back()}`
- L67 `onPress={() => setOptionsOpen(true)}`
- L77 `onSave={() => toggleSave(id)}`
- L78 `onClose={() => setOptionsOpen(false)}`
- L79 `onDeleted={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`
- L90 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: post.author.id } })}`
- L104 `onPress={() => router.push({ pathname: '/post/image', params: { uri: post.image, images: JSON.stringify([post.image]) }, }) }`
- L143 `onPress={() => { setDraft('@${index % 2 ? post.author.handle : 'dilnoza.k'} '); inputRef.current?.focus(); }}`
- L170 `onChangeText={setDraft}`
- L179 `onPress={() => setEmojiPickerOpen((open) => !open)}`
- L185 `onPress={submit}`
- L198 `onPress={() => { setDraft((value) => '${value}${emoji}'); setEmojiPickerOpen(false); }}`

## app/post/image.tsx

GestureDetector, Animated.View, Image, View, FlatList, ZoomImage, Pressable, Feather, Text

- L17 `Gesture.Pinch()`
- L24 `Gesture.Pan()`
- L36 `Gesture.Tap()`
- L49 `Gesture.Simultaneous(pinch, pan, doubleTap)`
- L91 `onPress={() => router.back()}`

## app/privacy.tsx

View, Text, Switch, SafeAreaView, ScreenHeader, ScrollView, Feather, PrivacyToggle

- L30 `onValueChange={(value) => setPreference(field, value)}`

## app/profile/edit.tsx

SafeAreaView, KeyboardAvoidingView, View, Pressable, Feather, Text, ScrollView, Avatar, TextInput, PrimaryButton

- L75 `onPress={() => router.back()}`
- L79 `onPress={save}`
- L86 `onPress={pickAvatar}`
- L89 `onPress={pickAvatar}`
- L95 `onChangeText={setName}`
- L101 `onChangeText={(value) => setUsername(value.replace(/^@/, ''))}`
- L110 `onChangeText={setBio}`
- L120 `onPress={save}`

## app/reels/[id].tsx

ReelsScreen



## app/saved.tsx

SafeAreaView, ScreenHeader, ScrollView, Pressable, Image, View, Text, Feather

- L24 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`

## app/settings.tsx

Pressable, View, Feather, Text, SafeAreaView, ScreenHeader, ScrollView, SettingsRow, Switch, Modal, PrimaryButton

- L27 `onPress={onPress}`
- L66 `onPress={() => router.push('/profile/edit')}`
- L72 `onPress={() => router.push('/privacy')}`
- L78 `onPress={() => router.push('/saved')}`
- L84 `onPress={() => router.push('/(auth)/forgot-password')}`
- L97 `onValueChange={(value) => setPreference('pushNotifications', value)}`
- L112 `onValueChange={(value) => setPreference('emailUpdates', value)}`
- L123 `onPress={() => setAppearanceOpen(true)}`
- L129 `onPress={() => Alert.alert('Language', 'English is active. Other languages coming soon.') }`
- L140 `onPress={() => router.push('/about')}`
- L146 `onPress={() => router.push('/help')}`
- L152 `onPress={() => router.push('/terms')}`
- L158 `onPress={() => router.push('/privacy')}`
- L161 `onPress={() => setLogoutOpen(true)}`
- L172 `onRequestClose={() => setLogoutOpen(false)}`
- L183 `onPress={logout}`
- L186 `onPress={() => setLogoutOpen(false)}`
- L196 `onRequestClose={() => setAppearanceOpen(false)}`
- L210 `onPress={() => { setAppearance(mode); setAppearanceOpen(false); }}`
- L224 `onPress={() => setAppearanceOpen(false)}`

## app/stories/[id].tsx

Story, View, GestureDetector, StatusBar, Image, KeyboardAvoidingView, SafeAreaView, PlaybackProgress, Text, Pressable, Feather, TextInput, Ionicons

- L101 `Gesture.Pan()`
- L154 `onPress={() => router.back()}`
- L164 `onPress={() => setReplying(false)}`
- L170 `onPress={retreat}`
- L175 `onPress={advance}`
- L190 `onChangeText={setDraft}`
- L196 `onSubmitEditing={submit}`
- L201 `onPress={submit}`
- L210 `onPress={() => setReplying(true)}`
- L223 `onPress={() => toggleLike(story.id)}`

## app/stories/create.tsx

SafeAreaView, View, Pressable, Feather, Text, Image, TextInput, PrimaryButton

- L48 `onPress={() => router.back()}`
- L59 `onPress={pick}`
- L65 `onPress={pick}`
- L80 `onChangeText={setCaption}`
- L86 `onPress={share}`

## app/terms.tsx

SafeAreaView, ScreenHeader, ScrollView, Text



## app/user/[id].tsx

SafeAreaView, View, Pressable, Feather, Text, ScrollView, Image, Avatar

- L29 `onPress={() => router.back()}`
- L36 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: person.id } })}`
- L81 `onPress={() => toggleFollow(person.id)}`
- L89 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: person.id } })}`
- L95 `onPress={() => router.push('/settings')}`
- L104 `onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}`

## components/Themed.tsx

DefaultText, DefaultView



## components/useColorScheme.ts





## components/useColorScheme.web.ts





## constants/Colors.ts





## src/components/Avatar.tsx

Image, View



## src/components/CommentHeart.tsx

Pressable, Ionicons

- L16 `onPress={() => toggle(id)}`

## src/components/LocationPicker.tsx

Pressable, Feather, View, Text, Modal, SafeAreaView, KeyboardAvoidingView, TextInput, FlatList

- L52 `onPress={() => { setCity(''); setQuery(''); setOpen(true); }}`
- L65 `onRequestClose={() => setOpen(false)}`
- L75 `onPress={() => setOpen(false)}`
- L80 `onPress={() => save('')}`
- L86 `onChangeText={setCity}`
- L95 `onChangeText={setQuery}`
- L102 `onPress={() => save(city.trim())}`
- L116 `onPress={() => save([city.trim(), item.name].filter(Boolean).join(', '))}`

## src/components/PhotoCrop.tsx

View, Text, GestureDetector, Animated.View, Image, Pressable, Feather

- L61 `Gesture.Pan()`
- L79 `Gesture.Pinch()`
- L98 `Gesture.Simultaneous(pinch, pan)`
- L100 `onLayout={(e) => setSize(e.nativeEvent.layout.width)}`
- L125 `onPress={action}`

## src/components/PlaybackProgress.tsx

View, Animated.View



## src/components/PostCaption.tsx

Text, Pressable, Modal, SafeAreaView, View, Avatar, Feather, ScrollView

- L32 `onPress={() => setOpen(true)}`
- L38 `onRequestClose={close}`
- L53 `onPress={close}`

## src/components/PostOptions.tsx

Modal, KeyboardAvoidingView, Animated.View, Pressable, View, Image, Text, Feather, ScrollView, TextInput

- L157 `onRequestClose={close}`
- L158 `onDismiss={runAction}`
- L168 `onPress={close}`
- L189 `onPress={close}`
- L201 `onPress={() => (inline ? run() : choose(run))}`
- L219 `onChangeText={setDraft}`
- L249 `onPress={confirm}`
- L266 `onPress={() => setMode('menu')}`

## src/components/RepostButton.tsx

Pressable, Animated.View, Feather

- L39 `onPress={() => { if (!active) { progress.set(0.3); progress.set(withSpring(1, { damping: 12, stiffness: 180 })); } onPress(); }}`

## src/components/auth/AuthFrame.tsx

View, Pressable, Feather, Image, Text, TextInput

- L35 `onPress={handleBack}`
- L87 `onChangeText={onChangeText}`

## src/components/navigation/LiquidTabBar.tsx

View, Pressable, Animated.View, ReelsIcon, Feather, GlassView, BlurView, TabItem

- L119 `onPress={() => { showTabBar(); Haptics.selectionAsync(); // Reanimated shared values are intentionally mutable in event handlers. // eslint-disable-next-line react-hooks/immutability scale.value = withSequence( withSpring(0.9, { damping: 14 }), withSpring(1, { damping: 15 }), ); navigateToTab(route.key); }}`

## src/components/navigation/metrics.ts





## src/components/navigation/scrollVisibility.ts





## src/components/reels/ReelControls.tsx

Pressable

- L34 `onLayout={(event) => { width.current = event.nativeEvent.layout.width; }}`
- L39 `onTouchStart={({ nativeEvent }) => { startY.current = nativeEvent.pageY; moved.current = false; }}`
- L43 `onTouchMove={({ nativeEvent }) => { if (Math.abs(nativeEvent.pageY - startY.current) > 10) moved.current = true; }}`
- L46 `onLongPress={(event) => { if (moved.current) return; holding.current = true; onHold(event.nativeEvent.locationX < width.current / 2); }}`
- L51 `onPressOut={() => { if (!holding.current) return; holding.current = false; onRelease(); }}`
- L56 `onPress={() => { if (moved.current) return; if (pending.current !== null) { clearTimeout(pending.current); pending.current = null; onDoubleTap(); return; } pending.current = setTimeout(() => { pending.current = null; onTap(); }, 240); }}`

## src/components/reels/ReelPreview.tsx

Pressable, Image, View, Feather, Text

- L21 `onPress={onPress}`

## src/components/reels/ReelsScreen.tsx

View, BlurTargetView, VideoView, Animated.View, BlurView, ReelControls, Text, ActivityIndicator, Pressable, Feather, SafeAreaView, Avatar, ScrollView, Ionicons, Action, RepostButton, PlaybackProgress, PostOptions, Modal, KeyboardAvoidingView, FlatList, CommentHeart, TextInput, ReelSlide, Animated.FlatList

- L223 `onTap={togglePlayback}`
- L224 `onDoubleTap={likeVideo}`
- L225 `onHold={startHold}`
- L226 `onRelease={endHold}`
- L241 `onPress={() => { paused.set(false); void player.replaceAsync(reel.videoUri).catch(() => { Alert.alert('Playback unavailable', 'Check your connection and try again.'); }); }}`
- L260 `onPress={onToggleMute}`
- L269 `onPress={() => (inTab ? router.push('/explore') : router.back())}`
- L282 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: reel.creator.id } }) }`
- L290 `onPress={() => router.push({ pathname: '/user/[id]', params: { id: reel.creator.id } }) }`
- L304 `onPress={onFollow}`
- L318 `onPress={toggleDescription}`
- L328 `onPress={toggleDescription}`
- L341 `onPress={toggleDescription}`
- L368 `onPress={() => { onLike(); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // Reanimated shared values are intentionally mutable in press handlers. // eslint-disable-next-line react-hooks/immutability likeScale.value = withSequence( withSpring(1.35, { damping: 7 }), withSpring(1, { damping: 11 }), ); }}`
- L392 `onPress={() => setSheetOpen(true)}`
- L394 `onPress={() => repost(reel.id)}`
- L399 `onPress={() => router.push({ pathname: '/messages/[id]', params: { id: reel.creator.id, reelId: reel.id }, }) }`
- L411 `onPress={() => shareReel(reel)}`
- L418 `onPress={onSave}`
- L424 `onPress={() => setOptionsOpen(true)}`
- L439 `onSave={onSave}`
- L441 `onClose={() => setOptionsOpen(false)}`
- L442 `onRemove={onDismiss}`
- L448 `onRequestClose={() => setSheetOpen(false)}`
- L450 `onPress={() => setSheetOpen(false)}`
- L480 `onChangeText={setDraft}`
- L485 `onSubmitEditing={() => { const value = draft.trim(); if (value) { onComment(value); setDraft(''); } }}`
- L495 `onPress={() => { const value = draft.trim(); if (value) { onComment(value); setDraft(''); } }}`
- L533 `onPress={onPress}`
- L613 `onLike={() => toggleReelLike(item.id)}`
- L614 `onSave={() => toggleReelSave(item.id)}`
- L615 `onComment={(message) => addReelComment(item.id, message)}`
- L616 `onFollow={() => toggleFollow(item.creator.id)}`
- L617 `onToggleMute={() => setMuted((value) => !value)}`
- L618 `onDismiss={() => { dismissReel(item.id); setActiveIndex(Math.max(0, Math.min(index, reels.length - 2))); if (!inTab && reels.length <= 1) router.back(); }}`
- L664 `onPress={() => (inTab ? router.navigate('/(tabs)') : router.back())}`
- L675 `onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}`
- L680 `onScroll={onScroll}`
- L684 `onMomentumScrollEnd={(event) => setActiveIndex( Math.max( 0, Math.min(reels.length - 1, Math.round(event.nativeEvent.contentOffset.y / height)), ), ) }`
- L706 `onViewableItemsChanged={onViewableItemsChanged}`

## src/components/reels/shareReel.ts





## src/components/sharePost.ts





## src/components/ui/PrimaryButton.tsx

AnimatedPressable, Text

- L28 `onPressIn={() => { // Reanimated shared values are intentionally mutable in event handlers. // eslint-disable-next-line react-hooks/immutability scale.value = withSpring(0.97, { damping: 16, stiffness: 260 }); }}`
- L33 `onPressOut={() => { // eslint-disable-next-line react-hooks/immutability scale.value = withSpring(1, { damping: 13, stiffness: 240 }); }}`
- L37 `onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}`

## src/components/ui/ScreenHeader.tsx

View, Pressable, Feather, Text

- L25 `onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}`

## src/data/feed.ts





## src/data/reels.ts





## src/data/stories.ts





## src/localization/en.ts





## src/localization/index.ts





## src/media/prepare.ts





## src/store/useSocialStore.ts





## src/theme/tokens.ts





## src/types/reel.ts





## src/types/social.ts




