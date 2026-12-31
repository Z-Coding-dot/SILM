import { LocationLine } from '../../src/components/ui/LocationLine';
import { CommentKeyboardView } from '../../src/components/ui/CommentKeyboardView';
import { useCommentQueue } from '../../src/services/api/commentQueue';
import { SendingPreview } from '../../src/components/ui/SendingPreview';
import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
import { readScreen, saveScreen, screenRevision } from '../../src/services/api/screenCache';
import { Loader } from '../../src/components/ui/Loader';
import { RowsSkeleton, PostSkeleton } from '../../src/components/ui/Skeleton';
import { reactTo, toggleComment } from '../../src/services/api/reactions';
import { Connections } from '../../src/components/Connections';
import { ManageComment } from '../../src/components/ManageComment';
import { PostCaption } from '../../src/components/PostCaption';
import { PostOptions } from '../../src/components/PostOptions';
import { CommentHeart } from '../../src/components/CommentHeart';
import { useRef, useCallback, useState, type ComponentRef } from 'react';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import {
  Platform,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { ImageStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { randomUUID } from 'expo-crypto';
import { request } from '../../src/services/api/client';
import { useSocialStore } from '../../src/store/useSocialStore';
import { type PostRow, type CommentRow, usePages, toPost } from '../../src/services/api/posts.api';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

export default function PostDetailScreen() {
  return (
    <CommentKeyboardView>
      <PostContent />
    </CommentKeyboardView>
  );
}
export function PostContent({ modal = false }: { modal?: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [likesOpen, showLikes] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const path = '/posts/' + encodeURIComponent(id);
  const [row, setRow] = useState<PostRow | null>(() => readScreen<PostRow>(path, true) ?? null);
  const [error, setError] = useState('');
  const { pending: posting, submit: enqueue } = useCommentQueue();
  const [commentError, setCommentError] = useState('');
  const [attempt, retry] = useState(0);
  const signed = useSocialStore((s) => s.isAuthenticated);
  const avatar = useSocialStore((state) => state.avatarUri);
  const [parent, setParent] = useState<string | null>(null);
  const lock = useRef(false);
  const page = usePages<CommentRow>(path + '/comments');
  const comments = page.rows;
  useFocusEffect(
    useCallback(() => {
      if (!signed || row?.id !== id || row?.owned) return;
      let active = true;
      void request<{ data: { views: number } }>(path + '/views', { method: 'POST' })
        .then(({ data }) => {
          if (active) setRow((old) => old && { ...old, views: data.views });
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, [signed, id, row?.id, row?.owned, path]),
  );
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const signal = controller.signal;
      setError('');
      setRow((old) => (old?.id === id ? old : null));
      const cached = readScreen<PostRow>(path);
      if (cached) {
        setRow(cached);
        return () => controller.abort();
      }
      const started = screenRevision();
      request<{ data: PostRow }>(path, { signal })
        .then((r) => {
          if (!signal.aborted) {
            setRow(r.data);
            saveScreen(path, r.data, started);
          }
        })
        .catch(() => {
          if (!signal.aborted) setRow(null);
          if (!signal.aborted)
            setError(
              attempt
                ? 'Still unable to load this post. Try again.'
                : 'Unable to load this post. Try again.',
            );
        });
      return () => controller.abort();
    }, [path, attempt, id]),
  );
  const [draft, setDraft] = useState('');
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  if (!row)
    return (
      <SafeAreaView style={styles.safe}>
        <Pressable accessibilityLabel="Go back" onPress={back}>
          <Text style={styles.missing}>Back</Text>
        </Pressable>
        {error ? (
          <Pressable onPress={() => retry((x) => x + 1)}>
            <Text style={styles.missing}>{error}</Text>
          </Pressable>
        ) : (
          <PostSkeleton />
        )}
      </SafeAreaView>
    );
  const post = toPost(row);
  const run = async (fn: () => Promise<void>, fail = setError) => {
    const guard = lock;
    if (guard.current) return;
    guard.current = true;
    fail('');
    try {
      if (!signed) {
        router.push('/(auth)/sign-in');
        return;
      }
      await fn();
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Try again.');
    } finally {
      guard.current = false;
    }
  };
  const act = (action: string, value?: string) =>
    run(async () => {
      switch (action) {
        case 'bookmark':
          await reactTo(path, 'bookmark', row, (patch) =>
            setRow((old) => old && { ...old, ...patch }),
          );
          break;
        case 'share': {
          const message = post.author.name + ': ' + post.caption + '\nkaraktar://post/' + post.id;
          if (Platform.OS === 'web' && !navigator.share) {
            await navigator.clipboard.writeText(message);
            setError('Copied to clipboard.');
          } else if ((await Share.share({ message })).action !== Share.sharedAction) return;
          await request(path + '/shares', { method: 'POST', body: { client_id: randomUUID() } });
          break;
        }
        case 'delete':
          await request(path, { method: 'DELETE' });
          back();
          break;
        case 'edit':
          setRow(
            (await request<{ data: PostRow }>(path, { method: 'PATCH', body: { caption: value } }))
              .data,
          );
          break;
        case 'report':
          await request('/reports', {
            method: 'POST',
            body: { target_type: 'post', target_id: id },
          });
          setRow((old) => old && { ...old, reported: true });
          break;
        case 'more':
        case 'less':
        case 'clear':
          await request(
            path + '/interest',
            action === 'clear' ? { method: 'DELETE' } : { method: 'PUT', body: { value: action } },
          );
          setRow((old) => old && { ...old, interest: action === 'clear' ? null : action });
          break;
      }
    });

  const submit = () =>
    enqueue(
      path,
      draft.trim(),
      parent,
      () => {
        setDraft('');
        setParent(null);
      },
      (data) => {
        page.setRows((old) => [data, ...old.filter((c) => c.id !== data.id)]);
        setRow((old) => old && { ...old, comments: old.comments + 1 });
      },
      () => {
        setDraft((old) => [draft.trim(), old].filter(Boolean).join('\n'));
      },
      setCommentError,
    );
  return (
    <SafeAreaView style={styles.safe} edges={modal ? ['bottom'] : ['top', 'bottom']}>
      {modal && (
        <View
          style={{
            alignSelf: 'center',
            backgroundColor: colors.line,
            width: 40,
            height: 4,
            borderRadius: 3,
            marginTop: 9,
          }}
        />
      )}
      <View style={styles.header}>
        <Pressable
          onPress={back}
          accessibilityLabel={modal ? 'Close comments' : 'Go back'}
          style={styles.back}
        >
          <Feather name={modal ? 'x' : 'arrow-left'} size={19} color={colors.ink} />
        </Pressable>
        <Text style={styles.heading}>{modal ? 'Comments' : 'Conversation'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="More post options"
          onPress={() => setOptionsOpen(true)}
          style={styles.back}
        >
          <Feather name="more-horizontal" size={21} color={colors.ink} />
        </Pressable>
      </View>
      <PostOptions
        visible={optionsOpen}
        post={post}
        saved={row.saved}
        remote={{ ...row, act }}
        onSave={() => act('bookmark')}
        onClose={() => setOptionsOpen(false)}
        onDeleted={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
      />
      {!!error && <Text style={styles.emptyText}>{error}</Text>}
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        style={{ flex: 1, minHeight: 0 }}
        keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View ${post.author.name}'s profile`}
          onPress={() =>
            row.owned
              ? router.navigate('/(tabs)/profile')
              : router.push({ pathname: '/user/[id]', params: { id: post.author.id } })
          }
          style={styles.author}
        >
          <Avatar uri={post.author.avatar} size={40} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[styles.name, modal && { fontSize: 15 }]}>
              {post.author.name}
            </Text>
            <LocationLine place={post.place} time={post.time} />
          </View>
        </Pressable>
        {!!post.image && (
          <Pressable
            accessibilityRole="imagebutton"
            accessibilityLabel="Open post photo"
            onPress={() =>
              router.push({
                pathname: '/post/image',
                params: { postId: post.id },
              })
            }
          >
            <Image
              source={{ uri: post.image }}
              contentFit="cover"
              style={[
                styles.image as ImageStyle,
                post.photoRatio ? { aspectRatio: post.photoRatio } : { height: 260 },
              ]}
            />
          </Pressable>
        )}
        <PostCaption post={post} />
        {!modal && (
          <Text style={styles.section} onPress={() => showLikes(true)}>
            Likes · {post.likes} Views · {post.views ?? 0}
          </Text>
        )}
        {likesOpen && (
          <Connections title="Likes" path={path + '/likes'} close={() => showLikes(false)} />
        )}
        <Text style={styles.section}>Comments · {post.comments + posting.length}</Text>
        {comments.length ? (
          comments.map((comment) => (
            <View key={comment.id} style={styles.comment}>
              <Avatar uri={comment.author.avatar ?? ''} size={33} />
              <ManageComment
                item={comment}
                onReply={() => {
                  setParent(comment.id);
                  setDraft(`@${comment.author.handle} `);
                  inputRef.current?.focus();
                }}
                onChange={(saved) => {
                  if (saved) page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c)));
                  else {
                    if (parent === comment.id) {
                      setParent(null);
                      setDraft('');
                    }
                    void page.refresh();
                    retry((v) => v + 1);
                  }
                }}
              />
              <CommentHeart
                id={comment.id}
                active={comment.liked}
                onToggle={() =>
                  toggleComment('/comments/' + comment.id + '/like', comment.liked, (liked) =>
                    page.setRows((old) =>
                      old.map((c) => (c.id === comment.id ? { ...c, liked } : c)),
                    ),
                  ).catch((e) => setError(e.message))
                }
              />
            </View>
          ))
        ) : page.loading || page.error ? null : (
          <View style={styles.empty}>
            <Feather name="message-circle" size={20} color={colors.brand} />
            <Text style={styles.emptyText}>Start a kind conversation.</Text>
          </View>
        )}
        {page.loading ? (
          comments.length ? (
            <Loader />
          ) : (
            <RowsSkeleton count={3} />
          )
        ) : page.cursor || page.error ? (
          <Pressable onPress={page.more}>
            <Text style={styles.emptyText}>{page.error || 'More comments'}</Text>
          </Pressable>
        ) : null}
        {posting.map((item) => (
          <SendingPreview key={item.id} body={item.body} />
        ))}
      </ScrollView>
      {parent && (
        <Pressable
          onPress={() => {
            setParent(null);
            setDraft('');
          }}
        >
          <Text style={styles.emptyText}>Cancel reply</Text>
        </Pressable>
      )}
      <View style={styles.composer}>
        <Avatar uri={avatar} size={32} />
        <GrowingTextInput
          minHeight={38}
          maxHeight={118}
          ref={inputRef}
          value={draft}
          onChangeText={(value) => {
            setCommentError('');
            setDraft(value);
          }}
          accessibilityLabel="Comment"
          placeholder="Add a thoughtful comment…"
          placeholderTextColor={colors.muted}
          style={styles.input}
          maxLength={300}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add an emoji"
          onPress={() => setEmojiPickerOpen((open) => !open)}
          style={styles.emojiButton}
        >
          <Feather name="smile" size={18} color={colors.secondary} />
        </Pressable>
        <Pressable
          accessibilityLabel="Send comment"
          accessibilityRole="button"
          hitSlop={7}
          onPress={submit}
          disabled={!draft.trim()}
          style={[styles.send, !draft.trim() && { opacity: 0.4 }]}
        >
          <Feather name="arrow-up" size={17} color="#FFFFFF" />
        </Pressable>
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
                setDraft((value) => `${value}${emoji}`);
                setEmojiPickerOpen(false);
              }}
              style={styles.emojiOption}
            >
              <Text style={styles.emoji}>{emoji}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    minHeight: 54,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heading: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  content: { paddingHorizontal: 16, paddingBottom: 22 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10, marginBottom: 11 },
  name: { color: colors.ink, fontSize: 11, fontWeight: '600' },
  image: { width: '100%', borderRadius: radius.lg },
  section: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 24, marginBottom: 5 },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 11 },
  empty: { alignItems: 'center', paddingVertical: 22, gap: 8 },
  emptyText: { color: colors.secondary, fontSize: 10 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.glass,
  },
  emojiButton: { width: 31, height: 38, alignItems: 'center', justifyContent: 'center' },
  emojiPicker: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 7,
    backgroundColor: colors.surface,
  },
  emojiOption: { minWidth: 34, minHeight: 34, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 21 },
  input: {
    flex: 1,
    lineHeight: 20,
    backgroundColor: colors.canvas,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
    color: colors.ink,
    fontSize: 14,
  },
  send: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missing: { textAlign: 'center', color: colors.secondary, marginTop: 30 },
}));
