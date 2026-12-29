import { tokenStore } from '../../src/services/api/token';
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
  KeyboardAvoidingView,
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
import { restoreAccount } from '../../src/services/api/auth.api';
import { type PostRow, type CommentRow, usePages, toPost } from '../../src/services/api/posts.api';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

export default function PostDetailScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [likesOpen, showLikes] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const path = '/posts/' + encodeURIComponent(id);
  const [row, setRow] = useState<PostRow | null>(null);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [avatar, setAvatar] = useState('');
  const [parent, setParent] = useState<string | null>(null);
  const pending = useRef({ key: '', uuid: '' });
  const lock = useRef(false);
  const page = usePages<CommentRow>(path + '/comments');
  const comments = page.rows;
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const signal = controller.signal;
      setError('');
      setRow(null);
      void restoreAccount(signal)
        .then((a) => {
          if (!signal.aborted) setAvatar(a?.avatar ?? '');
        })
        .catch(() => {});
      request<{ data: PostRow }>(path, { signal })
        .then((r) => {
          if (!signal.aborted) setRow(r.data);
        })
        .catch(() => {
          if (!signal.aborted)
            setError(
              attempt
                ? 'Still unable to load this post. Try again.'
                : 'Unable to load this post. Try again.',
            );
        });
      return () => controller.abort();
    }, [path, attempt]),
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
          <Text style={styles.missing}>Loading post…</Text>
        )}
      </SafeAreaView>
    );
  const post = toPost(row);
  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setError('');
    try {
      if (!(await tokenStore.read())) {
        router.push('/(auth)/sign-in');
        return;
      }
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      lock.current = false;
    }
  };
  const act = (action: string, value?: string) =>
    run(async () => {
      switch (action) {
        case 'bookmark':
          await request(path + '/bookmark', { method: row.saved ? 'DELETE' : 'PUT' });
          setRow({ ...row, saved: !row.saved });
          break;
        case 'share': {
          const message = post.author.name + ': ' + post.caption + '\nsilm://post/' + post.id;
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
          setRow({ ...row, reported: true });
          break;
        case 'more':
        case 'less':
        case 'clear':
          await request(
            path + '/interest',
            action === 'clear' ? { method: 'DELETE' } : { method: 'PUT', body: { value: action } },
          );
          setRow({ ...row, interest: action === 'clear' ? null : action });
          break;
      }
    });
  const submit = () =>
    run(async () => {
      const body = draft.trim();
      if (!body) return;
      const key = JSON.stringify([id, parent, body]);
      if (pending.current.key !== key) pending.current = { key, uuid: randomUUID() };
      const { data } = await request<{ data: CommentRow }>(path + '/comments', {
        method: 'POST',
        body: { body, parent_id: parent, client_id: pending.current.uuid },
      });
      pending.current.key = '';
      page.setRows((old) => [data, ...old.filter((x) => x.id !== data.id)]);
      setRow({ ...row, comments: row.comments + 1 });
      setDraft('');
      setParent(null);
    });
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'web' ? undefined : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        <View style={styles.header}>
          <Pressable onPress={back} accessibilityLabel="Go back" style={styles.back}>
            <Feather name="arrow-left" size={19} color={colors.ink} />
          </Pressable>
          <Text style={styles.heading}>Conversation</Text>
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
          automaticallyAdjustKeyboardInsets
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
            <View>
              <Text style={styles.name}>{post.author.name}</Text>
              <Text style={styles.meta}>
                {[post.place, post.time].filter(Boolean).join(' \u00b7 ')}
              </Text>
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
          <PostCaption post={post} style={styles.caption} />
          <Text style={styles.section} onPress={() => showLikes(true)}>
            Likes · {post.likes}
          </Text>
          {likesOpen && (
            <Connections title="Likes" path={path + '/likes'} close={() => showLikes(false)} />
          )}
          <Text style={styles.section}>Comments · {post.comments}</Text>
          {comments.length ? (
            comments.map((comment) => (
              <View key={comment.id} style={styles.comment}>
                <Avatar uri={comment.author.avatar ?? ''} size={33} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.commentName}>
                    {comment.author.name} <Text style={styles.commentBody}>{comment.body}</Text>
                  </Text>
                  <ManageComment
                    item={comment}
                    onChange={(saved) => {
                      if (saved)
                        page.setRows((old) => old.map((c) => (c.id === saved.id ? saved : c)));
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
                  <View style={styles.commentMeta}>
                    <Text style={styles.commentTime}>
                      {new Date(comment.created_at).toLocaleString()}
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Reply to ${comment.author.name}`}
                      onPress={() => {
                        setParent(comment.id);
                        setDraft(`@${comment.author.handle} `);
                        inputRef.current?.focus();
                      }}
                    >
                      <Text style={styles.reply}>Reply</Text>
                    </Pressable>
                  </View>
                </View>
                <CommentHeart
                  id={comment.id}
                  active={comment.liked}
                  onToggle={() =>
                    run(async () => {
                      await request('/comments/' + comment.id + '/like', {
                        method: comment.liked ? 'DELETE' : 'PUT',
                      });
                      page.setRows((old) =>
                        old.map((x) => (x.id === comment.id ? { ...x, liked: !x.liked } : x)),
                      );
                    })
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
            <Text style={styles.emptyText}>Loading comments…</Text>
          ) : page.cursor || page.error ? (
            <Pressable onPress={page.more}>
              <Text style={styles.emptyText}>{page.error || 'More comments'}</Text>
            </Pressable>
          ) : null}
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
          <TextInput
            ref={inputRef}
            value={draft}
            onChangeText={setDraft}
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
            onPress={submit}
            disabled={!draft.trim()}
            style={[styles.send, !draft.trim() && { opacity: 0.4 }]}
          >
            <Feather name="arrow-up" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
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
      </KeyboardAvoidingView>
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
  meta: { color: colors.muted, fontSize: 9, marginTop: 2 },
  image: { width: '100%', borderRadius: radius.lg },
  caption: { color: colors.secondary, fontSize: 11, lineHeight: 17, marginTop: 11 },
  section: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 24, marginBottom: 5 },
  comment: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 11 },
  commentName: { color: colors.ink, fontSize: 10, fontWeight: '600', lineHeight: 16 },
  commentBody: { color: colors.secondary, fontWeight: '400' },
  commentTime: { color: colors.muted, fontSize: 8, marginTop: 4 },
  commentMeta: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  reply: { color: colors.secondary, fontSize: 8, fontWeight: '600', marginTop: 4 },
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
    minHeight: 38,
    maxHeight: 75,
    backgroundColor: colors.canvas,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 9,
    color: colors.ink,
    fontSize: 10,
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
