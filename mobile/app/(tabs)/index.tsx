import { ManageComment } from '../../src/components/ManageComment';
import { SendingPreview } from '../../src/components/ui/SendingPreview';
import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
import { useLikeHeart } from '../../src/components/LikeHeart';
import { Loader } from '../../src/components/ui/Loader';
import { StoriesSkeleton, ReelRailSkeleton, PostSkeleton } from '../../src/components/ui/Skeleton';
import { useHomeMedia } from '../../src/services/api/home.api';
import { sharePost } from '../../src/components/sharePost';
import { RepostButton } from '../../src/components/RepostButton';
import { PostCaption } from '../../src/components/PostCaption';
import { CommentHeart } from '../../src/components/CommentHeart';
import { PostOptions } from '../../src/components/PostOptions';
import { useEffect, useRef, useState } from 'react';
import { Image } from 'expo-image';
import { Feather, Ionicons } from '@expo/vector-icons';
import { router, useIsFocused } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useReducedMotion,
  withTiming,
  withRepeat,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { Avatar } from '../../src/components/Avatar';
import { request } from '../../src/services/api/client';
import { randomUUID } from 'expo-crypto';
import { usePages, toPost, type PostRow, type CommentRow } from '../../src/services/api/posts.api';

import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';
import { en } from '../../src/localization/en';
import { ReelPreview } from '../../src/components/reels/ReelPreview';
import { tabBarBottom, tabBarHeight } from '../../src/components/navigation/metrics';
import {
  tabBarOffset,
  useTabBarScrollHandler,
} from '../../src/components/navigation/scrollVisibility';

const headerHeight = 58;
function HomeBrand() {
  const styles = useStyles();
  const phase = useSharedValue(0);
  const focused = useIsFocused();
  const reduced = useReducedMotion();
  useEffect(() => {
    phase.set(0);
    if (!focused || reduced) return;
    phase.set(withRepeat(withTiming(1, { duration: 8400, easing: Easing.linear }), -1));
    return () => cancelAnimation(phase);
  }, [focused, phase, reduced]);
  const word = useAnimatedStyle(() => ({
    opacity: interpolate(phase.value, [0, 0.38, 0.46, 0.91, 1], [1, 1, 0, 0, 1]),
    transform: [
      { translateY: interpolate(phase.value, [0, 0.38, 0.46, 0.91, 1], [0, 0, -9, 9, 0]) },
    ],
  }));
  const tagline = useAnimatedStyle(() => ({
    opacity: interpolate(phase.value, [0, 0.42, 0.5, 0.87, 0.95, 1], [0, 0, 1, 1, 0, 0]),
    transform: [
      { translateY: interpolate(phase.value, [0, 0.42, 0.5, 0.87, 0.95, 1], [9, 9, 0, 0, -9, -9]) },
    ],
  }));
  return (
    <View
      accessible
      accessibilityLabel="SILM. A world at peace, people connected."
      style={styles.brandLockup}
    >
      <Image
        source={require('../../assets/images/logo/Silm-transparent.png')}
        contentFit="contain"
        style={styles.brandMark}
      />
      <View style={styles.brandCopy}>
        <Animated.Text style={[styles.brand, word]}>SILM</Animated.Text>
        <Animated.Text numberOfLines={1} adjustsFontSizeToFit style={[styles.slogan, tagline]}>
          A world at peace, people connected.
        </Animated.Text>
      </View>
    </View>
  );
}
function Story({
  name,
  uri,
  userId,
  own = false,
  seen = false,
  hasStory = false,
}: {
  name: string;
  uri: string;
  userId: string;
  own?: boolean;
  seen?: boolean;
  hasStory?: boolean;
}) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.story}>
      <Pressable
        style={styles.storyPressable}
        accessibilityRole="button"
        accessibilityLabel={
          own ? (hasStory ? 'View your story' : 'Create your story') : `View ${name}'s story`
        }
        onPress={() =>
          own && !hasStory
            ? router.push(
                useSocialStore.getState().isAuthenticated ? '/stories/create' : '/(auth)/sign-in',
              )
            : router.push({ pathname: '/stories/[id]', params: { id: userId } })
        }
      >
        <View style={styles.storyAvatar}>
          <Avatar uri={uri} size={62} ring={!own || hasStory} seen={seen} />
        </View>
        <Text numberOfLines={1} style={[styles.storyName, own && { color: colors.secondary }]}>
          {name}
        </Text>
      </Pressable>
      {own && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add to your story"
          onPress={() =>
            router.push(
              useSocialStore.getState().isAuthenticated ? '/stories/create' : '/(auth)/sign-in',
            )
          }
          style={styles.storyAdd}
        >
          <Feather name="plus" color="#FFFFFF" size={13} />
        </Pressable>
      )}
    </View>
  );
}

const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

function Post({
  row,
  refresh,
  update,
}: {
  row: PostRow;
  refresh: () => void;
  update: (patch: Partial<PostRow>, author?: boolean) => void;
}) {
  const post = toPost(row);
  const styles = useStyles();
  const colors = useColors();
  const avatar = useSocialStore((s) => s.avatarUri);
  const signed = useSocialStore((s) => s.isAuthenticated);
  const path = '/posts/' + row.id;
  const { liked, saved, reposted, likes, comments: totalComments, reposts = 0, saves = 0 } = row;
  const following = row.relationship === 'following';
  const [commentEntries, setEntries] = useState<CommentRow[]>([]);
  const [error, setError] = useState('');
  const [posting, setPosting] = useState('');
  const [commentError, setCommentError] = useState('');
  const commentLock = useRef(false);
  const busy = useRef(false);
  const commentLoad = useRef<AbortController | null>(null);
  const [reply, setReply] = useState<CommentRow | null>(null);
  const commentInput = useRef<React.ComponentRef<typeof GrowingTextInput>>(null);
  const pendingComment = useRef({ key: '', id: '' });
  const run = async (fn: () => Promise<void>, fail = setError, preview = '') => {
    if (!signed) {
      router.push('/(auth)/sign-in');
      return;
    }
    const guard = preview ? commentLock : busy;
    if (guard.current) return;
    guard.current = true;
    if (preview) setPosting(preview);
    fail('');
    try {
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      if (preview) setPosting('');
      guard.current = false;
    }
  };
  const heart = useLikeHeart();
  const change = (action: string, active: boolean) =>
    run(async () => {
      const { data } = await request<{ data: { active: boolean; count: number } }>(
        path + '/' + action,
        { method: active ? 'DELETE' : 'PUT' },
      );
      if (action === 'like') {
        update({ liked: data.active, likes: data.count });
        if (data.active) heart.show();
      } else if (action === 'bookmark') update({ saved: data.active, saves: data.count });
      else update({ reposted: data.active, reposts: data.count });
    });
  const onSave = () => change('bookmark', saved);
  const like = () => change('like', liked);
  const onFollow = () =>
    run(async () => {
      const { data } = await request<{ data: { state: PostRow['relationship'] } }>(
        '/users/' + row.author.id + '/follow',
        { method: row.relationship === 'none' ? 'PUT' : 'DELETE' },
      );
      update({ relationship: data.state }, true);
    });
  const open = () => router.push({ pathname: '/post/[id]', params: { id: row.id } });
  const onComment = (body: string) =>
    run(
      async () => {
        const key = JSON.stringify([body, reply?.id]);
        if (key !== pendingComment.current.key) pendingComment.current = { key, id: randomUUID() };
        const { data } = await request<{ data: CommentRow }>(path + '/comments', {
          method: 'POST',
          body: { body, parent_id: reply?.id, client_id: pendingComment.current.id },
        });
        pendingComment.current.key = '';
        setReply(null);
        setCommentDraft('');
        commentLoad.current?.abort();
        setEntries((old) => [data, ...old.filter((c) => c.id !== data.id)].slice(0, 3));
        update({ comments: totalComments + 1 });
        setCommentsOpen(true);
      },
      setCommentError,
      body,
    );
  const options = (action: string, value?: string) =>
    run(async () => {
      if (action === 'bookmark') {
        await request(path + '/bookmark', { method: saved ? 'DELETE' : 'PUT' });
      } else if (action === 'share') {
        await sharePost(post, () =>
          request<void>(path + '/shares', { method: 'POST', body: { client_id: randomUUID() } }),
        );
        return;
      } else if (action === 'report')
        await request('/reports', {
          method: 'POST',
          body: { target_id: row.id, target_type: 'post' },
        });
      else if (action === 'edit')
        await request(path, { method: 'PATCH', body: { caption: value } });
      else if (action === 'delete') await request(path, { method: 'DELETE' });
      else
        await request(
          path + '/interest',
          action === 'clear' ? { method: 'DELETE' } : { method: 'PUT', body: { value: action } },
        );
      refresh();
    });
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentDraft, setCommentDraft] = useState('');
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  useEffect(() => {
    if (!commentsOpen) return;
    const controller = new AbortController();
    commentLoad.current = controller;
    request<{ data: CommentRow[] }>(path + '/comments', { signal: controller.signal })
      .then((r) => {
        if (!controller.signal.aborted) setEntries(r.data.slice(0, 3));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Unable to load comments.');
      });
    return () => controller.abort();
  }, [commentsOpen, path]);
  return (
    <View style={styles.post}>
      <PostOptions
        remote={{ ...row, act: options }}
        visible={optionsOpen}
        post={post}
        saved={saved}
        onSave={onSave}
        onClose={() => setOptionsOpen(false)}
      />
      {!!error && <Text style={styles.emptyText}>{error}</Text>}
      <View style={styles.postHead}>
        <Pressable
          onPress={() =>
            row.owned
              ? router.navigate('/(tabs)/profile')
              : router.push({ pathname: '/user/[id]', params: { id: post.author.id } })
          }
        >
          <Avatar uri={post.author.avatar} size={43} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 11 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Text style={styles.author}>{post.author.name}</Text>
            {post.author.verified && (
              <View style={styles.verified}>
                <Feather name="check" size={8} color="#FFFFFF" />
              </View>
            )}
          </View>
          <Text style={styles.postMeta}>
            {[post.place, post.time].filter(Boolean).join(' \u00b7 ')}
          </Text>
        </View>
        {row.relationship === 'pending' ? (
          <Text onPress={onFollow} style={styles.followText}>
            Requested
          </Text>
        ) : (
          !row.owned && (
            <Pressable onPress={onFollow} style={styles.follow}>
              <Text style={styles.followText}>{following ? 'Unfollow' : 'Follow'}</Text>
            </Pressable>
          )
        )}
        <Pressable
          accessibilityLabel="More post options"
          hitSlop={10}
          style={styles.more}
          onPress={() => setOptionsOpen(true)}
        >
          <Feather name="more-horizontal" size={20} color={colors.secondary} />
        </Pressable>
      </View>
      {!!post.image && (
        <Pressable
          style={[
            styles.postImageFrame,
            post.photoRatio ? { aspectRatio: post.photoRatio } : { height: 265 },
          ]}
          accessibilityRole="imagebutton"
          accessibilityLabel={`Open photo shared by ${post.author.name}`}
          onPress={() =>
            router.push({
              pathname: '/post/image',
              params: { postId: post.id },
            })
          }
        >
          <Image
            source={{ uri: post.image }}
            cachePolicy="memory-disk"
            transition={180}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
            accessibilityLabel={`Photo shared by ${post.author.name}`}
          />
          {heart.overlay}
        </Pressable>
      )}
      <View style={!post.image && styles.textFrame}>
        <PostCaption post={post} />
        {!post.image && heart.overlay}
      </View>
      <View style={styles.postActions}>
        <View style={styles.actionGroup}>
          <Pressable
            onPress={like}
            accessibilityRole="button"
            accessibilityLabel={liked ? 'Unlike post' : 'Like post'}
            style={styles.actionButton}
          >
            <View style={styles.actionIcon}>
              <Ionicons
                name={liked ? 'heart' : 'heart-outline'}
                size={22}
                color={liked ? '#ff3855' : colors.ink}
              />
            </View>
            <Text style={styles.actionCount}>{compact.format(likes)}</Text>
          </Pressable>
          <Pressable
            onPress={() => setCommentsOpen((open) => !open)}
            accessibilityLabel="Comments"
            style={styles.actionButton}
          >
            <View style={styles.actionIcon}>
              <Feather name="message-circle" size={20} color={colors.ink} />
            </View>
            <Text style={styles.actionCount}>{compact.format(totalComments)}</Text>
          </Pressable>
          <RepostButton active={reposted} onPress={() => change('repost', reposted)}>
            <Text style={styles.actionCount}>{compact.format(reposts)}</Text>
          </RepostButton>
          <Pressable
            onPress={() => options('share')}
            accessibilityLabel="Share post"
            style={styles.actionButton}
          >
            <View style={styles.actionIcon}>
              <Feather name="send" size={19} color={colors.ink} />
            </View>
            <Text style={styles.actionCount}>{compact.format(post.shares ?? 0)}</Text>
          </Pressable>
        </View>
        <Pressable
          onPress={onSave}
          accessibilityRole="button"
          accessibilityLabel={saved ? 'Remove bookmark' : 'Bookmark post'}
          style={styles.actionButton}
        >
          <View style={styles.actionIcon}>
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={20}
              color={saved ? colors.activePostIcon : colors.ink}
            />
          </View>
          <Text style={styles.actionCount}>{compact.format(saves)}</Text>
        </Pressable>
      </View>
      <Pressable onPress={open}>
        <Text style={styles.commentLink}>{`View all ${totalComments} comments`}</Text>
      </Pressable>
      {commentsOpen && (
        <View style={styles.inlineComments}>
          {commentEntries.map((entry) => (
            <View key={entry.id} style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
              <ManageComment
                item={entry}
                onReply={() => {
                  setReply(entry);
                  setCommentDraft('@' + entry.author.handle + ' ');
                  commentInput.current?.focus();
                }}
                onChange={(saved) => {
                  setEntries((old) =>
                    saved
                      ? old.map((c) => (c.id === saved.id ? saved : c))
                      : old.filter((c) => c.id !== entry.id),
                  );
                  if (!saved) {
                    if (reply?.id === entry.id) {
                      setReply(null);
                      setCommentDraft('');
                    }
                    update({ comments: Math.max(0, totalComments - 1) });
                  }
                }}
              />
              <CommentHeart
                id={entry.id}
                active={entry.liked}
                onToggle={() =>
                  run(async () => {
                    await request('/comments/' + entry.id + '/like', {
                      method: entry.liked ? 'DELETE' : 'PUT',
                    });
                    setEntries((old) =>
                      old.map((c) => (c.id === entry.id ? { ...c, liked: !c.liked } : c)),
                    );
                  })
                }
              />
            </View>
          ))}
        </View>
      )}
      {reply && (
        <Pressable
          onPress={() => {
            setReply(null);
            setCommentDraft('');
          }}
        >
          <Text style={{ color: colors.brandDeep, paddingVertical: 10 }}>Cancel reply</Text>
        </Pressable>
      )}
      <SendingPreview body={posting} />
      <View style={styles.commentEntry}>
        <Avatar uri={avatar} size={28} />
        <GrowingTextInput
          ref={commentInput}
          minHeight={32}
          maxHeight={112}
          maxLength={300}
          editable={!posting}
          value={posting ? '' : commentDraft}
          onChangeText={(value) => {
            setCommentError('');
            setCommentDraft(value);
          }}
          placeholder={en.addComment}
          placeholderTextColor={colors.muted}
          style={styles.commentInput}
          accessibilityLabel="Write a comment"
          onFocus={() => setCommentsOpen(true)}
        />
        {commentDraft.trim() ? (
          <Pressable
            accessibilityRole="button"
            disabled={!!posting}
            accessibilityLabel="Post comment"
            style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => {
              onComment(commentDraft.trim());
            }}
          >
            <Feather name="arrow-up-circle" size={20} color={colors.brand} />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add an emoji"
            hitSlop={8}
            onPress={() => setEmojiPickerOpen((open) => !open)}
          >
            <Feather name="smile" size={17} color={colors.secondary} />
          </Pressable>
        )}
      </View>
      {!!commentError && (
        <Text accessibilityRole="alert" style={{ color: colors.fieldError, paddingHorizontal: 16 }}>
          {commentError}
        </Text>
      )}
      {emojiPickerOpen && (
        <View style={styles.emojiPicker}>
          {['😊', '❤️', '👏', '✨', '🙏', '🌿'].map((emoji) => (
            <Pressable
              key={emoji}
              accessibilityLabel={`Add ${emoji}`}
              onPress={() => {
                setCommentDraft((draft) => `${draft}${emoji}`);
                setEmojiPickerOpen(false);
              }}
              style={styles.emojiOption}
            >
              <Text style={styles.emoji}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const styles = useStyles();
  const onFeedScroll = useTabBarScrollHandler();
  const insets = useSafeAreaInsets();
  const headerMotion = useAnimatedStyle(() => ({
    transform: [{ translateY: -headerHeight * tabBarOffset.value }],
    opacity: 1 - tabBarOffset.value,
  }));

  const [filter, setFilter] = useState<'For you' | 'Following'>('For you');
  const signed = useSocialStore((s) => s.isAuthenticated);
  const feed = usePages<PostRow>(
    '/feed?filter=' + (filter === 'Following' ? 'following' : 'for-you'),
  );
  const stories = useSocialStore((state) => state.stories);
  const reels = useSocialStore((state) => state.reels);
  const avatarUri = useSocialStore((state) => state.avatarUri);
  const media = useHomeMedia(signed);
  const username = useSocialStore((s) => s.username);
  const ownStory = stories.find((story) => signed && story.author.handle === username);
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    void feed.refresh().finally(() => setRefreshing(false));
    media.refresh();
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1, overflow: 'hidden' }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.ScrollView
          onScroll={onFeedScroll}
          scrollEventThrottle={16}
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              colors={[colors.brand]}
              progressBackgroundColor={colors.surface}
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={colors.brand}
              progressViewOffset={headerHeight}
            />
          }
          contentContainerStyle={{
            paddingTop: headerHeight,
            paddingBottom: tabBarHeight + tabBarBottom(insets.bottom) + 12,
          }}
        >
          {media.failed && (
            <Pressable onPress={media.refresh}>
              <Text style={styles.emptyLink}>Could not check messages. Retry</Text>
            </Pressable>
          )}
          <View style={styles.storyHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>YOUR CIRCLE</Text>
              <Text style={styles.sectionTitle}>{en.stories}</Text>
            </View>
            <Pressable
              onPress={() =>
                stories.length
                  ? router.push({ pathname: '/stories/[id]', params: { id: stories[0].id } })
                  : router.push(signed ? '/stories/create' : '/(auth)/sign-in')
              }
            >
              <Text style={styles.seeAll}>
                See all <Feather name="arrow-right" size={12} color={colors.brand} />
              </Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.stories}
          >
            <Story
              name={en.yourStory}
              uri={avatarUri}
              userId={ownStory?.id ?? 'you'}
              own
              hasStory={!!ownStory}
              seen={ownStory?.viewed ?? false}
            />
            {media.storyPage.loading && !stories.length && <StoriesSkeleton />}
            {stories
              .filter((story) => story.id !== ownStory?.id)
              .map((story) => (
                <Story
                  key={story.id}
                  name={story.author.name.split(' ')[0]}
                  uri={story.author.avatar}
                  userId={story.id}
                  seen={story.viewed}
                />
              ))}
          </ScrollView>
          {media.storyPage.loading ? (
            stories.length ? (
              <Loader />
            ) : null
          ) : media.storyPage.error || media.storyPage.cursor ? (
            <Pressable onPress={media.storyPage.more}>
              <Text style={styles.emptyLink}>{media.storyPage.error || 'More stories'}</Text>
            </Pressable>
          ) : null}
          <View style={styles.reelHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>SHORT MOMENTS</Text>
              <Text style={styles.sectionTitle}>Reels for you</Text>
            </View>
            <Pressable onPress={() => router.navigate('/(tabs)/reels')}>
              <Text style={styles.seeAll}>See all</Text>
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.reelRail}
          >
            {reels.slice(0, 5).map((reel) => (
              <ReelPreview
                key={reel.id}
                reel={reel}
                compact
                onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}
              />
            ))}
            {media.reelPage.loading ? (
              reels.length ? null : (
                <ReelRailSkeleton />
              )
            ) : media.reelPage.error ? (
              <Pressable onPress={media.reelPage.more}>
                <Text style={styles.emptyLink}>{media.reelPage.error}</Text>
              </Pressable>
            ) : (
              reels.length === 0 && (
                <Pressable
                  onPress={() => router.navigate(signed ? '/(tabs)/create' : '/(auth)/sign-in')}
                  style={styles.emptyReels}
                >
                  <Feather name="video" size={18} color={colors.brand} />
                  <Text style={styles.emptyReelsText}>No Reels yet. Create the first one.</Text>
                </Pressable>
              )
            )}
          </ScrollView>
          <View style={styles.feedHeading}>
            <View>
              <Text style={styles.sectionEyebrow}>THE COMMUNITY</Text>
              <Text style={styles.sectionTitle}>A little closer</Text>
            </View>
            <View style={styles.filterPill}>
              {(['For you', 'Following'] as const).map((item) => (
                <Pressable
                  key={item}
                  onPress={() =>
                    item === 'Following' && !signed
                      ? router.push('/(auth)/sign-in')
                      : setFilter(item)
                  }
                  style={[styles.filterItem, filter === item && styles.filterSelected]}
                >
                  <Text style={[styles.filterText, filter === item && styles.filterTextSelected]}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
          {!signed && (
            <Pressable onPress={() => router.push('/(auth)/sign-in')}>
              <Text style={styles.emptyLink}>Sign in</Text>
            </Pressable>
          )}
          {feed.rows.map((row) => (
            <Post
              key={row.id}
              row={row}
              refresh={feed.refresh}
              update={(patch, author) =>
                feed.setRows((old) =>
                  old.map((item) =>
                    (author ? item.author.id === row.author.id : item.id === row.id)
                      ? { ...item, ...patch }
                      : item,
                  ),
                )
              }
            />
          ))}
          {feed.loading ? (
            feed.rows.length ? (
              <Loader />
            ) : (
              <PostSkeleton />
            )
          ) : feed.error || feed.cursor ? (
            <Pressable onPress={feed.more}>
              <Text style={styles.emptyLink}>{feed.error || 'Load more'}</Text>
            </Pressable>
          ) : (
            feed.rows.length === 0 && (
              <View style={styles.empty}>
                <Feather name="users" size={22} color={colors.brand} />
                <Text style={styles.emptyTitle}>Your circle is getting started</Text>
                <Text style={styles.emptyText}>
                  Follow people in Explore to see their moments here.
                </Text>
                <Pressable onPress={() => router.push('/explore')}>
                  <Text style={styles.emptyLink}>
                    Find people <Feather name="arrow-right" size={12} />
                  </Text>
                </Pressable>
              </View>
            )
          )}
          <View style={styles.endNote}>
            <View style={styles.endRule} />
            <Feather name="sun" size={15} color={colors.brand} />
            <View style={styles.endRule} />
            <Text style={styles.endText}>Good to have you here.</Text>
          </View>
        </Animated.ScrollView>
        <Animated.View style={[styles.header, headerMotion]}>
          <HomeBrand />
          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerIcon}
              accessibilityLabel="Explore"
              onPress={() => router.push('/explore')}
            >
              <Feather name="search" size={19} color={colors.ink} />
            </Pressable>
            <Pressable
              style={styles.headerIcon}
              accessibilityLabel="Messages"
              onPress={() => router.push(signed ? '/messages' : '/(auth)/sign-in')}
            >
              <Feather name="message-circle" size={19} color={colors.ink} />
              {media.unread ? <View style={styles.messageDot} /> : null}
            </Pressable>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    height: headerHeight,
    paddingHorizontal: 21,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.canvas,
  },
  brandCopy: { flex: 1, height: 46, justifyContent: 'center', overflow: 'hidden' },
  slogan: {
    position: 'absolute',
    left: 0,
    right: 0,
    fontSize: 13,
    lineHeight: 17,
    fontWeight: '600',
    color: colors.brandDeep,
  },
  brandLockup: { flex: 1, marginRight: 8, flexDirection: 'row', alignItems: 'center', gap: 7 },
  brandMark: { width: 28, height: 28, borderRadius: 9 },
  brand: { color: colors.ink, fontSize: 22, fontWeight: '700', letterSpacing: -0.8 },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerIcon: {
    width: 38,
    height: 38,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    position: 'relative',
  },
  messageDot: {
    position: 'absolute',
    width: 7,
    height: 7,
    right: 8,
    top: 8,
    borderRadius: 4,
    backgroundColor: colors.coral,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },

  storyHeading: {
    marginTop: 15,
    marginHorizontal: 21,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  sectionEyebrow: {
    fontSize: 9,
    color: colors.brand,
    fontWeight: '700',
    letterSpacing: 1.65,
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.ink, letterSpacing: -0.45 },
  seeAll: { color: colors.brand, fontSize: 11, fontWeight: '600', paddingBottom: 2 },
  stories: { paddingHorizontal: 17, paddingTop: 13, paddingBottom: 18, gap: 15 },
  story: { width: 70, alignItems: 'center' },
  storyPressable: { width: '100%', alignItems: 'center' },
  storyAvatar: { width: 62, height: 62, position: 'relative' },
  storyName: {
    width: '100%',
    textAlign: 'center',
    marginTop: 6,
    fontSize: 10,
    color: colors.ink,
    fontWeight: '500',
  },
  storyAdd: {
    position: 'absolute',
    right: 2,
    top: 43,
    height: 21,
    width: 21,
    borderRadius: 12,
    backgroundColor: colors.brand,
    borderWidth: 2,
    borderColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedHeading: {
    paddingHorizontal: 21,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  reelHeading: {
    paddingHorizontal: 21,
    paddingTop: 4,
    paddingBottom: 11,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  reelRail: { paddingHorizontal: 17, paddingBottom: 12, gap: 9 },
  emptyReels: {
    minHeight: 80,
    flex: 1,
    borderRadius: 15,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
    paddingHorizontal: 15,
  },
  emptyReelsText: { color: colors.brandDeep, fontSize: 10, fontWeight: '600' },
  filterPill: {
    flexDirection: 'row',
    padding: 3,
    backgroundColor: colors.canvasAlt,
    borderRadius: 13,
  },
  filterItem: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  filterSelected: { backgroundColor: colors.surface },
  filterText: { fontSize: 10, color: colors.secondary, fontWeight: '500' },
  filterTextSelected: { color: colors.brandDeep, fontWeight: '700' },
  post: {
    backgroundColor: colors.surface,
    marginHorizontal: 12,
    marginTop: 10,
    borderRadius: radius.lg,
    paddingTop: 13,
    paddingHorizontal: 13,
    paddingBottom: 12,
    overflow: 'hidden',
  },
  postHead: { flexDirection: 'row', alignItems: 'center', marginBottom: 11 },
  author: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  verified: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  postMeta: { color: colors.muted, fontSize: 10, marginTop: 2 },
  follow: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.brandSoft,
    marginRight: 4,
  },
  followText: { color: colors.brandDeep, fontSize: 9, fontWeight: '600' },
  more: { padding: 4 },
  postImageFrame: {
    width: '100%',
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: colors.brandSoft,
  },
  textFrame: { minHeight: 88, justifyContent: 'center' },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
  actionGroup: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionButton: { minWidth: 44, minHeight: 50, alignItems: 'center', justifyContent: 'center' },
  actionIcon: { height: 26, justifyContent: 'center' },
  actionCount: { color: colors.ink, fontSize: 11, fontWeight: '600', marginTop: 1 },
  commentLink: { color: colors.muted, fontSize: 10, marginTop: 4 },
  commentEntry: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    marginTop: 10,
    paddingTop: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inlineComments: { gap: 12, marginTop: 5 },
  commentInput: { color: colors.ink, fontSize: 14, lineHeight: 20, flex: 1, paddingVertical: 6 },
  emojiPicker: { flexDirection: 'row', justifyContent: 'space-around', paddingTop: 10 },
  emojiOption: { minWidth: 34, minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 21 },
  endNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginVertical: 25,
  },
  endRule: { height: 1, width: 40, backgroundColor: colors.line },
  endText: { color: colors.muted, fontSize: 10 },
  empty: {
    marginHorizontal: 20,
    marginTop: 15,
    alignItems: 'center',
    padding: 25,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  emptyTitle: { color: colors.ink, fontSize: 13, fontWeight: '600', marginTop: 10 },
  emptyText: {
    color: colors.secondary,
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 16,
    marginTop: 5,
  },
  emptyLink: { color: colors.brand, fontSize: 11, fontWeight: '600', marginTop: 11 },
}));
