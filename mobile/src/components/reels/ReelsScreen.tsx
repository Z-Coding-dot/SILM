import { LocationLine } from '../ui/LocationLine';
import { CommentKeyboardView } from '../ui/CommentKeyboardView';
import { SendingPreview } from '../ui/SendingPreview';
import { GrowingTextInput } from '../ui/GrowingTextInput';
import { captionDirection } from '../../localization/captionDirection';
import { useLikeHeart } from '../LikeHeart';
import { Image } from 'expo-image';
import { Loader } from '../ui/Loader';
import { RowsSkeleton, ReelSkeleton } from '../ui/Skeleton';
import { ManageComment } from '../ManageComment';
import { Connections } from '../Connections';
import { tabBarOffset, useTabBarScrollHandler } from '../navigation/scrollVisibility';
import { RepostButton } from '../RepostButton';
import { useReelActions, type Reel } from '../../services/api/reels.api';
import { usePages } from '../../services/api/posts.api';
import { request } from '../../services/api/client';
import { tokenStore } from '../../services/api/token';
import { PostOptions } from '../PostOptions';
import { ReelControls } from './ReelControls';
import { CommentHeart } from '../CommentHeart';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  AppState,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEvent } from 'expo';
import { BlurTargetView, BlurView } from 'expo-blur';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Feather, Ionicons } from '@expo/vector-icons';
import { router, useIsFocused, useNavigation } from 'expo-router';
import { tabBarHeight, tabBarBottom } from '../navigation/metrics';
import { PlaybackProgress } from '../PlaybackProgress';
import Animated, {
  Easing,
  useAnimatedScrollHandler,
  useComposedEventHandler,
  type SharedValue,
  withTiming,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useColors, createThemedStyles } from '../../theme/tokens';
import { Avatar } from '../Avatar';

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function setRate(player: import('expo-video').VideoPlayer, rate: number) {
  player.playbackRate = rate;
}
function ReelSlide({
  inTab,
  reel,
  index,
  height,
  pageOffset,
  dragStart,
  active,
  muted,
  update,
  onToggleMute,
  onDismiss,
}: {
  inTab: boolean;
  reel: Reel;
  index: number;
  height: number;
  pageOffset: SharedValue<number>;
  dragStart: SharedValue<number>;
  active: boolean;
  muted: boolean;
  update: (patch: Partial<Reel> | ((current: Reel) => Partial<Reel>), creator?: boolean) => void;
  onToggleMute: () => void;
  onDismiss: () => void;
}) {
  const colors = useColors();
  const styles = useStyles();
  const commentInput = useRef<React.ComponentRef<typeof GrowingTextInput>>(null);
  const blurTarget = useRef<React.ComponentRef<typeof View>>(null);
  const blurStyle = useAnimatedStyle(() => {
    const distance = Math.abs(pageOffset.value - index);
    return {
      opacity: dragStart.value === index && distance < 1 ? Math.min(0.9, distance * 1.8) : 0,
    };
  });
  const insets = useSafeAreaInsets();
  const headerMotion = useAnimatedStyle(() => ({
    opacity: 1 - tabBarOffset.value,
    transform: [{ translateY: -72 * tabBarOffset.value }],
  }));
  const lowerMotion = useAnimatedStyle(() => ({
    transform: [{ translateY: tabBarHeight * tabBarOffset.value }],
  }));
  const bottom = inTab ? tabBarHeight + tabBarBottom(insets.bottom) : insets.bottom;
  const player = useVideoPlayer(reel.videoUri, (instance) => {
    instance.loop = true;
    instance.muted = muted;
    instance.timeUpdateEventInterval = 0.1;
  });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying: playing } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const buffering = status === 'loading' || status === 'idle';
  const playbackError = status === 'error';
  const { reposted, likes, liked, saved } = reel;
  const [likesOpen, showLikes] = useState(false);
  const [sheet, setSheet] = useState<'comments' | 'details' | null>(null);
  const sheetOpen = sheet !== null;
  const details = sheet === 'details';
  const openCreator = () => {
    setSheet(null);
    if (reel.owned) router.navigate('/(tabs)/profile');
    else router.push({ pathname: '/user/[id]', params: { id: reel.creator.id } });
  };
  const {
    act,
    draft,
    setDraft,
    page,
    heart,
    error,
    posting,
    commentError,
    setCommentError,
    submit,
    reply,
    setReply,
  } = useReelActions(reel, sheetOpen, update, onDismiss);
  const likeHeart = useLikeHeart();
  const onLike = () => act('like', undefined, likeHeart.show);
  const onSave = () => act('bookmark');
  const onFollow = () => act('follow');
  const paused = useSharedValue(false);
  const [hint, setHint] = useState('');

  const togglePlayback = () => {
    if (!active) return;
    paused.set(player.playing);
    if (paused.get()) player.pause();
    else player.play();
  };
  const likeVideo = () => {
    if (!liked) onLike();
    else likeHeart.show();
  };
  const startHold = (left: boolean) => {
    if (left) {
      player.seekBy(-10);
      setHint('-10 s');
    } else {
      setRate(player, 2);
      player.play();
      setHint('2x');
    }
  };
  const endHold = () => {
    setRate(player, 1);
    if (paused.get() || !active) player.pause();
    setHint('');
  };
  const progress = useSharedValue(0);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const description = reel.caption?.trim() ?? '';
  const direction = captionDirection(description);
  const longCaption = description.length > 90 || description.includes('\n');
  useEffect(() => {
    if (!active || !playing || sheetOpen || optionsOpen) return;
    const started = Date.now();
    const track = () => {
      const watched_ms = Math.min(100000, reel.durationMs, Date.now() - started);
      if (watched_ms < 100) return;
      void tokenStore
        .read()
        .then((token) =>
          token
            ? request('/reels/' + reel.id + '/views', { method: 'POST', body: { watched_ms } })
            : undefined,
        )
        .catch(() => {});
    };
    const timer = setTimeout(track, Math.min(reel.durationMs, 2000));
    return () => {
      clearTimeout(timer);
      track();
    };
  }, [active, playing, optionsOpen, sheetOpen, reel.durationMs, reel.id]);

  useEffect(() => {
    // Synchronize a native player property with its React control state.
    // eslint-disable-next-line react-hooks/immutability
    player.muted = muted;
  }, [muted, player]);
  useEffect(() => {
    if (!active) {
      paused.set(false);
      setRate(player, 1);
      player.pause();
      return;
    }
    // Request playback again after AVPlayer finishes preparing the item.
    if (!paused.get() && !optionsOpen && !sheetOpen && !likesOpen && status !== 'error')
      player.play();
    else player.pause();
  }, [active, player, optionsOpen, sheetOpen, likesOpen, status, paused]);
  useEffect(() => {
    if (!active) return;
    const timeSub = player.addListener('timeUpdate', ({ currentTime }) => {
      const duration = player.duration;
      if (duration > 0 && Number.isFinite(duration)) {
        const fraction = Math.max(0, Math.min(1, currentTime / duration));
        progress.set(
          fraction < progress.get()
            ? fraction
            : withTiming(fraction, { duration: 100, easing: Easing.linear }),
        );
      }
    });
    return () => {
      timeSub.remove();
    };
  }, [active, player, progress]);

  return (
    <View style={[styles.page, { height }]}>
      <BlurTargetView pointerEvents="none" ref={blurTarget} style={StyleSheet.absoluteFill}>
        {!details && (
          <VideoView
            surfaceType="textureView"
            player={player}
            style={styles.video}
            contentFit="cover"
            nativeControls={false}
          />
        )}
        {(buffering || details) && !!reel.thumbnailUri && (
          <Image
            source={{ uri: reel.thumbnailUri }}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
        )}
      </BlurTargetView>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, blurStyle]}>
        <BlurView
          intensity={35}
          tint="dark"
          blurTarget={blurTarget}
          blurMethod="dimezisBlurViewSdk31Plus"
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View pointerEvents="none" style={styles.scrim} />
      <ReelControls
        active={active && !sheetOpen && !optionsOpen}
        playing={playing}
        onTap={togglePlayback}
        onDoubleTap={likeVideo}
        onHold={startHold}
        onRelease={endHold}
      />
      {hint ? (
        <View pointerEvents="none" style={[styles.playGlyph, { top: '24%' }]}>
          <Text style={styles.username}>{hint}</Text>
        </View>
      ) : null}
      {buffering && !playbackError && (
        <View pointerEvents="none" style={styles.loader}>
          <Loader light />
        </View>
      )}
      {playbackError && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry video"
          style={styles.error}
          onPress={() => {
            paused.set(false);
            void player.replaceAsync(reel.videoUri).catch(() => {
              Alert.alert('Playback unavailable', 'Check your connection and try again.');
            });
          }}
        >
          <Feather name="alert-circle" size={18} color="#FFF" />
          <Text style={styles.errorText}>Video unavailable. Tap to retry.</Text>
        </Pressable>
      )}
      {!playing && !buffering && !playbackError && (
        <View pointerEvents="none" style={styles.playGlyph}>
          <Feather name="play" size={32} color="#FFFFFF" />
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={muted ? 'Unmute reels' : 'Mute reels'}
        onPress={onToggleMute}
        style={[styles.glassButton, styles.soundButton]}
      >
        <Feather name={muted ? 'volume-x' : 'volume-2'} color="#FFF" size={17} />
      </Pressable>
      {likeHeart.overlay}
      <SafeAreaView edges={['top']} pointerEvents="box-none" style={styles.overlay}>
        <Animated.View style={[styles.topBar, inTab && headerMotion]}>
          <Pressable
            accessibilityLabel={inTab ? 'Explore' : 'Back'}
            onPress={() => (inTab ? router.push('/explore') : router.back())}
            style={styles.glassButton}
          >
            <Feather name={inTab ? 'search' : 'arrow-left'} color="#FFF" size={20} />
          </Pressable>
          <Text style={styles.topTitle}>Reels</Text>
          <View style={{ width: 38 }} />
        </Animated.View>
        <Animated.View
          style={[styles.bottomContent, inTab && lowerMotion, { paddingBottom: bottom + 17 }]}
        >
          <View style={styles.creatorRow}>
            <Pressable
              style={styles.authorLink}
              onPress={openCreator}
              accessibilityLabel={'View profile of ' + reel.creator.name}
            >
              <Avatar uri={reel.creator.avatar} size={39} />
              <View style={styles.creatorInfo}>
                <View style={styles.nameRow}>
                  <Text numberOfLines={1} style={[styles.username, { flexShrink: 1 }]}>
                    @{reel.creator.handle}
                  </Text>
                  {reel.creator.verified && (
                    <View style={styles.verified} accessible accessibilityLabel="Verified account">
                      <Feather name="check" size={10} color="#fff" />
                    </View>
                  )}
                </View>
                <LocationLine place={reel.place} overlay />
              </View>
            </Pressable>
            {!reel.owned && (
              <Pressable onPress={onFollow} style={styles.follow}>
                <Text style={styles.followText}>
                  {reel.relationship === 'pending'
                    ? 'Requested'
                    : reel.relationship === 'following'
                      ? 'Following'
                      : 'Follow'}
                </Text>
              </Pressable>
            )}
          </View>
          <View
            style={{
              alignSelf: 'flex-start',
              flexDirection: 'row',
              gap: 5,
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.48)',
              paddingVertical: 3,
              paddingHorizontal: 8,
              borderRadius: 14,
              marginVertical: 4,
            }}
          >
            <Feather name="eye" color="#fff" size={13} />
            <Text
              style={{
                fontWeight: '600',
                fontSize: 12,
                color: '#fff',
                textShadowColor: '#000',
                textShadowRadius: 4,
              }}
            >
              {compact.format(reel.views ?? 0)} views
            </Text>
          </View>
          {!!description && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open reel description and comments"
              onPress={() => setSheet('details')}
              style={{ paddingVertical: 4 }}
            >
              <Text numberOfLines={2} style={[styles.caption, direction]}>
                {description}
              </Text>
              {longCaption && (
                <Text style={[styles.caption, { fontWeight: '700' }, direction]}>More</Text>
              )}
            </Pressable>
          )}
          <Text numberOfLines={1} style={styles.audio}>
            <Feather name="music" size={10} color="#FFF" /> {reel.audioTitle}
          </Text>
        </Animated.View>
        <Animated.View
          style={[
            styles.actions,
            inTab && lowerMotion,
            {
              bottom: bottom + 14,
            },
          ]}
        >
          <Pressable
            style={[styles.action, styles.countedAction]}
            accessibilityRole="button"
            accessibilityLabel={liked ? 'Unlike Reel' : 'Like Reel'}
            accessibilityValue={{ text: String(likes) }}
            onPress={onLike}
          >
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={25}
              color={liked ? '#FF3040' : '#FFF'}
            />
            <Text
              accessibilityLabel="View Reel likes"
              onPress={(e) => {
                e.stopPropagation();
                showLikes(true);
              }}
              style={styles.actionCount}
            >
              {compact.format(likes)}
            </Text>
          </Pressable>
          <Action
            icon="message-circle"
            label="Comments"
            count={reel.comments + posting.length}
            onPress={() => setSheet('comments')}
          />
          <RepostButton video active={reposted} onPress={() => act('repost')} />
          {!reel.owned && (
            <Action
              icon="corner-up-left"
              label="Private"
              onPress={() =>
                router.push({
                  pathname: '/messages/[id]',
                  params: { id: reel.creator.id, reelId: reel.id },
                })
              }
            />
          )}
          <Action icon="send" label="Share" count={reel.shares ?? 0} onPress={() => act('share')} />
          <Action
            icon="bookmark"
            label={saved ? 'Remove bookmark' : 'Save'}
            active={saved}
            count={reel.saves ?? 0}
            onPress={onSave}
          />
          <Pressable
            style={styles.action}
            accessibilityLabel="More reel options"
            accessibilityRole="button"
            onPress={() => setOptionsOpen(true)}
          >
            <Feather name="more-horizontal" size={23} color="#FFF" />
          </Pressable>
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[styles.progressTrack, inTab && lowerMotion, { bottom: bottom + 5 }]}
        >
          <PlaybackProgress progress={progress} />
        </Animated.View>
      </SafeAreaView>
      {!!error && !sheetOpen && (
        <Text
          style={{
            position: 'absolute',
            left: 16,
            top: 100,
            color: 'white',
            backgroundColor: '#333',
            padding: 8,
          }}
        >
          {error}
        </Text>
      )}
      {likesOpen && (
        <Connections
          title="Likes"
          path={'/reels/' + reel.id + '/likes'}
          close={() => showLikes(false)}
        />
      )}
      <PostOptions
        remote={{ ...reel, act }}
        reel={reel}
        visible={optionsOpen}
        onSave={onSave}
        saved={saved}
        onClose={() => setOptionsOpen(false)}
        onRemove={onDismiss}
      />
      <Modal
        transparent
        visible={sheetOpen}
        animationType="slide"
        onRequestClose={() => setSheet(null)}
      >
        <Pressable style={styles.modalBackdrop} onPress={() => setSheet(null)} />
        <CommentKeyboardView
          style={{ flex: 1, justifyContent: 'flex-end' }}
          pointerEvents="box-none"
        >
          <View style={[styles.sheet, { height: height * (details ? 0.91 : 0.62) }]}>
            <View style={styles.sheetHandle} />
            <Pressable accessibilityLabel="Close comments" onPress={() => setSheet(null)}>
              <Text style={styles.sheetTitle}>
                {details ? 'Reel' : 'Comments · ' + (reel.comments + posting.length)} ×
              </Text>
            </Pressable>
            {!!error && <Text style={styles.noComments}>{error}</Text>}
            <FlatList
              keyboardShouldPersistTaps="handled"
              style={{ flex: 1 }}
              ListHeaderComponent={
                <>
                  {details && (
                    <View style={{ gap: 12 }}>
                      <Pressable
                        style={styles.authorLink}
                        onPress={openCreator}
                        accessibilityLabel={'Open profile of ' + reel.creator.name}
                      >
                        <Avatar uri={reel.creator.avatar} size={40} />
                        <View style={styles.creatorInfo}>
                          <Text
                            style={{ color: colors.ink, fontSize: 15, fontWeight: '700' }}
                            numberOfLines={1}
                          >
                            {reel.creator.name || '@' + reel.creator.handle}
                          </Text>
                          <LocationLine place={reel.place} />
                        </View>
                      </Pressable>
                      <View
                        style={{
                          width: '100%',
                          height: Math.min(400, height * 0.41),
                          borderRadius: 16,
                          overflow: 'hidden',
                          backgroundColor: '#080a09',
                        }}
                      >
                        <VideoView
                          player={player}
                          surfaceType="textureView"
                          style={styles.video}
                          contentFit="contain"
                          nativeControls
                        />
                      </View>
                      <Text
                        selectable
                        style={[{ color: colors.ink, fontSize: 15, lineHeight: 22 }, direction]}
                      >
                        {description}
                      </Text>
                      <Text
                        style={{
                          color: colors.ink,
                          fontWeight: '700',
                          paddingTop: 14,
                          borderTopWidth: StyleSheet.hairlineWidth,
                          borderColor: colors.line,
                        }}
                      >
                        Comments · {reel.comments + posting.length}
                      </Text>
                    </View>
                  )}
                  {posting.map((item) => (
                    <SendingPreview key={item.id} body={item.body} />
                  ))}
                </>
              }
              data={page.rows}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.commentList}
              ListEmptyComponent={
                page.loading ? (
                  <RowsSkeleton count={3} />
                ) : (
                  <Text style={styles.noComments}>
                    {page.error ? '' : 'Start the conversation.'}
                  </Text>
                )
              }
              ListFooterComponent={
                page.cursor || page.error ? (
                  <Pressable onPress={page.more}>
                    <Text style={styles.noComments}>{page.error || 'More comments'}</Text>
                  </Pressable>
                ) : undefined
              }
              renderItem={({ item }) => (
                <View style={styles.commentRow}>
                  <Avatar uri={item.author.avatar ?? ''} size={30} />
                  <ManageComment
                    item={item}
                    onReply={() => {
                      setReply(item);
                      setDraft('@' + item.author.handle + ' ');
                      commentInput.current?.focus();
                    }}
                    reel
                    onChange={(saved) => {
                      if (saved)
                        page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c)));
                      else {
                        if (reply?.id === item.id) {
                          setReply(null);
                          setDraft('');
                        }
                        void page.refresh();
                        request<{ data: Reel }>('/reels/' + reel.id)
                          .then((r) => update({ comments: r.data.comments }))
                          .catch(() => update({ comments: Math.max(0, reel.comments - 1) }));
                      }
                    }}
                  />
                  <CommentHeart id={item.id} active={item.liked} onToggle={() => heart(item)} />
                </View>
              )}
            />
            {reply && (
              <Pressable
                onPress={() => {
                  setReply(null);
                  setDraft('');
                }}
              >
                <Text style={{ color: colors.brand }}>Cancel reply</Text>
              </Pressable>
            )}
            <View style={{ marginBottom: Math.max(insets.bottom, 8) }}>
              <View style={styles.composer}>
                <GrowingTextInput
                  ref={commentInput}
                  minHeight={36}
                  maxHeight={116}
                  value={draft}
                  onChangeText={(value) => {
                    setCommentError('');
                    setDraft(value);
                  }}
                  placeholder="Add a comment…"
                  placeholderTextColor={colors.muted}
                  style={styles.commentInput}
                  maxLength={300}
                  accessibilityLabel="Reel comment"
                />
                <Pressable
                  accessibilityLabel="Post comment"
                  accessibilityRole="button"
                  style={{
                    width: 48,
                    minHeight: 48,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                  disabled={!draft.trim()}
                  onPress={submit}
                >
                  <Feather name="arrow-up-circle" size={23} color={colors.brand} />
                </Pressable>
              </View>
              {!!commentError && (
                <Text accessibilityRole="alert" style={{ color: colors.fieldError }}>
                  {commentError}
                </Text>
              )}
            </View>
          </View>
        </CommentKeyboardView>
      </Modal>
    </View>
  );
}

function Action({
  count,
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  active?: boolean;
  count?: number;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={icon === 'corner-up-left' ? 'Reply privately' : label}
      accessibilityValue={count == null ? undefined : { text: String(count) }}
      style={[styles.action, count != null && styles.countedAction]}
      onPress={onPress}
    >
      {icon === 'bookmark' ? (
        <Ionicons name={active ? 'bookmark' : 'bookmark-outline'} size={24} color="#FFF" />
      ) : (
        <Feather name={icon} size={23} color="#FFF" />
      )}
      {count != null && <Text style={styles.actionCount}>{compact.format(count)}</Text>}
    </Pressable>
  );
}

export function ReelsScreen({ initialId, inTab = false }: { initialId?: string; inTab?: boolean }) {
  const styles = useStyles();
  const page = usePages<Reel>(
    initialId ? '/reels/' + encodeURIComponent(initialId) : '/reels',
    true,
    !!initialId,
  );
  const { rows: reels, setRows } = page;
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const focused = useIsFocused();
  const navigation = useNavigation();
  useEffect(() => {
    if (inTab) return navigation.addListener('blur', () => setMuted(false));
  }, [navigation, inTab]);
  const [foreground, setForeground] = useState(AppState.currentState !== 'background');
  const windowSize = useWindowDimensions();
  const [viewportHeight, setViewportHeight] = useState(windowSize.height);
  const height = Math.max(1, viewportHeight);
  const pageOffset = useSharedValue(activeIndex);
  const dragStart = useSharedValue(activeIndex);
  const barScroll = useTabBarScrollHandler(inTab);
  const pageScroll = useAnimatedScrollHandler({
    onBeginDrag: (event) => {
      dragStart.value = Math.round(event.contentOffset.y / height);
    },
    onScroll: (event) => {
      pageOffset.value = event.contentOffset.y / height;
    },
  });
  const onScroll = useComposedEventHandler([pageScroll, barScroll]);
  const viewability = useMemo(() => ({ itemVisiblePercentThreshold: 75 }), []);
  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const index = viewableItems[0]?.index;
      if (index != null) setActiveIndex(index);
    },
    [],
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => setForeground(state === 'active'));
    return () => sub.remove();
  }, []);
  const renderItem = useCallback(
    ({ item, index }: { item: Reel; index: number }) => (
      <ReelSlide
        inTab={inTab}
        reel={item}
        index={index}
        height={height}
        pageOffset={pageOffset}
        dragStart={dragStart}
        active={index === activeIndex && focused && foreground}
        muted={muted}
        update={(patch, creator) =>
          setRows((old) =>
            old.map((r) =>
              (creator ? r.creator.id === item.creator.id : r.id === item.id)
                ? { ...r, ...(typeof patch === 'function' ? patch(r) : patch) }
                : r,
            ),
          )
        }
        onToggleMute={() => setMuted((value) => !value)}
        onDismiss={() => {
          setRows((old) => old.filter((r) => r.id !== item.id));
          setActiveIndex(Math.max(0, Math.min(index, reels.length - 2)));
          if (!inTab && reels.length <= 1) router.back();
        }}
      />
    ),
    [
      activeIndex,
      inTab,
      height,
      focused,
      foreground,
      pageOffset,
      dragStart,
      muted,
      setRows,
      reels.length,
    ],
  );
  const keyExtractor = useCallback((item: Reel) => item.id, []);
  const initialIndex = useMemo(
    () =>
      Math.max(
        0,
        reels.findIndex((item) => item.id === initialId),
      ),
    [initialId, reels],
  );
  if (!reels.length && (page.loading || page.error))
    return (
      <View style={[styles.root, styles.emptyReels]}>
        {page.loading && !page.error && <ReelSkeleton inTab={inTab} />}
        {!!page.error && (
          <Pressable disabled={page.loading} onPress={page.refresh}>
            <Text style={styles.emptyReelsTitle}>{page.error}</Text>
          </Pressable>
        )}
        {(!!page.error || !inTab) && (
          <SafeAreaView edges={['top']} style={!page.error && styles.loadingBack}>
            <Pressable
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
            >
              <Text style={styles.emptyReelsCopy}>Go back</Text>
            </Pressable>
          </SafeAreaView>
        )}
      </View>
    );
  if (reels.length === 0) {
    return (
      <View style={[styles.root, styles.emptyReels]}>
        <Feather name="video-off" size={32} color="#FFFFFF" />
        <Text style={styles.emptyReelsTitle}>No Reels to show</Text>
        <Text style={styles.emptyReelsCopy}>Create a Reel or return to your feed.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => (inTab ? router.navigate('/(tabs)') : router.back())}
          style={styles.emptyReelsButton}
        >
          <Text style={styles.emptyReelsButtonText}>Go back</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View
      style={styles.root}
      onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
    >
      {viewportHeight > 0 && (
        <Animated.FlatList<Reel>
          accessibilityLabel="Reels"
          onScroll={onScroll}
          scrollEventThrottle={16}
          removeClippedSubviews={false}
          contentInsetAdjustmentBehavior="never"
          onMomentumScrollEnd={(event) =>
            setActiveIndex(
              Math.max(
                0,
                Math.min(reels.length - 1, Math.round(event.nativeEvent.contentOffset.y / height)),
              ),
            )
          }
          onEndReached={() => {
            if (page.cursor && !page.loading && !page.error) void page.more();
          }}
          ListFooterComponent={
            page.error ? (
              <Pressable onPress={page.more}>
                <Text style={styles.emptyReelsTitle}>{page.error}</Text>
              </Pressable>
            ) : undefined
          }
          data={reels}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          nestedScrollEnabled
          pagingEnabled={Platform.OS !== 'android'}
          snapToInterval={Platform.OS === 'android' ? height : undefined}
          disableIntervalMomentum={Platform.OS === 'android'}
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewability}
        />
      )}
    </View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  root: { flex: 1, backgroundColor: '#050806' },
  emptyReels: { alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  emptyReelsTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  emptyReelsCopy: { color: 'rgba(255,255,255,0.75)', fontSize: 12, textAlign: 'center' },
  loadingBack: { position: 'absolute', top: 16, left: 18 },
  emptyReelsButton: {
    marginTop: 7,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.brand,
  },
  emptyReelsButtonText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  video: { width: '100%', height: '100%' },
  page: { width: '100%', backgroundColor: '#101612', overflow: 'hidden' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.16)' },
  overlay: { ...StyleSheet.absoluteFill },
  topBar: {
    height: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  glassButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: 'rgba(12,20,15,0.34)',
  },
  topTitle: { color: '#FFF', fontSize: 15, fontWeight: '700' },
  loader: { position: 'absolute', top: '50%', alignSelf: 'center' },
  error: { position: 'absolute', top: '48%', alignSelf: 'center', alignItems: 'center', gap: 7 },
  errorText: { color: '#FFF', fontSize: 12 },
  soundButton: { position: 'absolute', top: '48%', alignSelf: 'center', marginTop: -50 },
  playGlyph: {
    position: 'absolute',
    top: '48%',
    alignSelf: 'center',
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(0,0,0,0.32)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomContent: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 68,
    paddingLeft: 16,
    paddingRight: 6,
  },
  creatorRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 8 },
  authorLink: { flexDirection: 'row', gap: 9, alignItems: 'center', flexShrink: 1 },
  creatorInfo: { flexShrink: 1, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  verified: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  username: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  caption: {
    color: '#FFF',
    fontSize: 13,
    lineHeight: 18,
    textShadowColor: '#0009',
    textShadowRadius: 4,
  },
  audio: { color: '#F7F7F7', fontSize: 10, marginTop: 6 },
  follow: {
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.8)',
    borderRadius: 7,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  followText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  progressTrack: { position: 'absolute', left: 12, right: 12, flexDirection: 'row' },
  actions: { position: 'absolute', right: 13, alignItems: 'center', gap: 0 },
  action: { width: 48, height: 44, justifyContent: 'center', alignItems: 'center' },
  countedAction: { height: 54, gap: 2 },
  actionCount: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: '#0009',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  sound: {
    position: 'absolute',
    right: 2,
    width: 37,
    height: 37,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  modalBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.42)' },
  sheet: {
    maxHeight: '97%',
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 10,
  },
  sheetHandle: {
    alignSelf: 'center',
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.line,
    marginBottom: 12,
  },
  sheetTitle: {
    textAlign: 'center',
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  commentList: { paddingVertical: 12, gap: 13 },
  noComments: { color: colors.muted, textAlign: 'center', marginTop: 30, fontSize: 12 },
  commentRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 9 },
  composer: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  commentInput: { flex: 1, color: colors.ink, fontSize: 14, lineHeight: 20, paddingVertical: 8 },
}));
