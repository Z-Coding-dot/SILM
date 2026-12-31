import { TextStory } from '../../src/components/TextStory';
import {
  readScreen,
  saveScreen,
  screenRevision,
  forgetScreen,
} from '../../src/services/api/screenCache';
import { relativeTime } from '../../src/localization/time';
import { SendingPreview } from '../../src/components/ui/SendingPreview';
import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
import { captionDirection } from '../../src/localization/captionDirection';
import { Loader } from '../../src/components/ui/Loader';
import { request } from '../../src/services/api/client';
import type { StoryRow } from '../../src/services/api/home.api';
import { tokenStore } from '../../src/services/api/token';
import { randomUUID } from 'expo-crypto';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Avatar } from '../../src/components/Avatar';
import { useRef, useCallback, useEffect, useMemo, useState } from 'react';
import { PlaybackProgress } from '../../src/components/PlaybackProgress';
import { Feather, Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSocialStore } from '../../src/store/useSocialStore';

function StoryVideo({
  uri,
  paused,
  ready,
  failed,
}: {
  uri: string;
  paused: boolean;
  ready: () => void;
  failed: () => void;
}) {
  const player = useVideoPlayer(uri);
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [player, paused]);
  useEffect(() => {
    const sub = player.addListener('statusChange', (event) => {
      if (event.status === 'error') failed();
    });
    return () => sub.remove();
  }, [player, failed]);
  return (
    <VideoView
      player={player}
      nativeControls={false}
      contentFit="cover"
      onFirstFrameRender={ready}
      style={StyleSheet.absoluteFill}
    />
  );
}
const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
export default function StoryViewer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Story key={id} id={id} />;
}
function cachedStory(base: string) {
  const row = readScreen<StoryRow>(base);
  return row && Date.parse(row.expires_at) > Date.now() ? row : undefined;
}
function Story({ id }: { id: string }) {
  const [currentId, setCurrentId] = useState(id);
  const focused = useIsFocused();
  const stories = useSocialStore((state) => state.stories);
  const base = '/stories/' + encodeURIComponent(currentId);
  const [loaded, setLoaded] = useState<StoryRow | undefined>(() => cachedStory(base));
  const [attempt, retry] = useState(0);
  const [error, setError] = useState('');
  const [replyError, setReplyError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');
  const pending = useRef({ key: '', uuid: '' });
  const signed = useSocialStore((s) => s.isAuthenticated);
  useEffect(() => {
    if (!focused) return;
    const controller = new AbortController();
    if (cachedStory(base)) return;
    const started = screenRevision();
    request<{ data: StoryRow }>(base, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          saveScreen(base, data, started);
          setLoaded(data);
          setError('');
          setReady(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Story unavailable. Try again.');
      });
    return () => controller.abort();
  }, [base, attempt, focused]);
  const index = Math.max(
    0,
    stories.findIndex((item) => item.id === currentId),
  );
  const story = loaded?.id === currentId ? loaded : undefined;
  const storyId = story?.id;
  const textOnly = !!story && !story.image && !story.video;
  const playable = ready || textOnly;
  const nextImage = stories[index + 1]?.image;
  useEffect(() => {
    if (nextImage && /^https?:/.test(nextImage))
      void Image.prefetch(nextImage, 'memory-disk').catch(() => false);
  }, [nextImage]);
  const progress = useSharedValue(0);
  const [replying, setReplying] = useState(false);
  const [draft, setDraft] = useState('');
  const [restart, setRestart] = useState(0);
  const liked = story?.liked ?? false;
  const lock = useRef(false);
  const act = async (action: 'reply' | 'like' | 'delete') => {
    if (!story || lock.current) return;
    if (!signed && !(await tokenStore.read())) {
      router.push('/(auth)/sign-in');
      return;
    }
    lock.current = true;
    setBusy(true);
    setReplyError('');
    setError('');
    setNotice('');
    try {
      if (action === 'delete') {
        await request(base, { method: 'DELETE' });
        close();
      } else if (action === 'reply') {
        const body = draft.trim();
        if (!body) return;
        const key = JSON.stringify([currentId, body]);
        if (pending.current.key !== key) pending.current = { key, uuid: randomUUID() };
        await request(base + '/replies', {
          method: 'POST',
          body: { body, client_id: pending.current.uuid },
        });
        pending.current.key = '';
        setDraft('');
        setReplying(false);
        setNotice('Reply sent');
      } else {
        setLoaded((old) => (old?.id === currentId ? { ...old, liked: !liked } : old));
        const { data } = await request<{ data: StoryRow }>(base + '/like', {
          method: liked ? 'DELETE' : 'PUT',
        });
        setLoaded((old) => (old?.id === data.id ? { ...old, liked: data.liked } : old));
      }
    } catch (e) {
      if (action === 'like') setLoaded((old) => (old?.id === currentId ? { ...old, liked } : old));
      (action === 'reply' ? setReplyError : setError)(
        e instanceof Error ? e.message : 'Please try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  const submit = () => void act('reply');
  const reset = () => {
    setError('');
    setReady(false);
    setLoaded(undefined);
    forgetScreen(base);
    retry((n) => n + 1);
  };
  const failed = useCallback(() => setError('Media unavailable. Try again.'), []);
  useEffect(() => {
    if (!playable || !storyId || !focused) return;
    const controller = new AbortController();
    void tokenStore
      .read()
      .then((token) => {
        if (token && !controller.signal.aborted)
          return request(base + '/view', { method: 'PUT', signal: controller.signal });
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('View could not be saved. Try again.');
      });
    return () => controller.abort();
  }, [playable, storyId, focused, base]);
  useEffect(() => {
    if (!story?.expires_at) return;
    const timer = setTimeout(close, Math.max(0, Date.parse(story.expires_at) - Date.now()));
    return () => clearTimeout(timer);
  }, [story?.expires_at]);
  useEffect(() => {
    if (!replying || Platform.OS === 'web') return;
    const sub = Keyboard.addListener('keyboardDidHide', () => setReplying(false));
    return () => sub.remove();
  }, [replying]);
  const showStory = useCallback(
    (target: number) => {
      const next = stories[target];
      if (!next) {
        if (target >= stories.length) close();
        else setRestart((n) => n + 1);
        return;
      }
      setDraft('');
      setReplying(false);
      setError('');
      setNotice('');
      setConfirm(false);
      if (next.id !== currentId) {
        setReady(false);
        setLoaded(cachedStory('/stories/' + encodeURIComponent(next.id)));
      } else setRestart((n) => n + 1);
      setCurrentId(next.id);
    },
    [stories, currentId],
  );
  const advance = useCallback(() => showStory(index + 1), [showStory, index]);
  const retreat = useCallback(() => showStory(index - 1), [showStory, index]);
  useEffect(() => {
    if (!storyId) return;

    progress.set(0);
  }, [storyId, progress, restart]);
  const paused = replying || !focused || busy || confirm || !!error;
  const durationMs = story?.duration_ms || (textOnly ? 10000 : 6500);
  useEffect(() => {
    if (!storyId || paused || !playable) return;
    const duration = Math.max(0, durationMs * (1 - progress.get()));
    progress.set(
      withTiming(1, { duration, easing: Easing.linear, reduceMotion: ReduceMotion.Never }),
    );
    const timer = setTimeout(advance, duration);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [storyId, advance, progress, paused, playable, restart, durationMs]);
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(focused && !replying && !busy && !confirm)
        .runOnJS(true)
        .onEnd((event) => {
          if (
            Math.abs(event.translationY) > 90 &&
            Math.abs(event.translationY) > Math.abs(event.translationX)
          )
            close();
          else if (event.translationX < -65) advance();
          else if (event.translationX > 65) retreat();
        }),
    [advance, retreat, focused, replying, busy, confirm],
  );
  if (!story)
    return (
      <SafeAreaView style={styles.root}>
        <Pressable accessibilityLabel="Close story" onPress={close} style={styles.close}>
          <Feather name="x" color="white" size={20} />
        </Pressable>
        <Pressable disabled={!error} onPress={reset}>
          {error ? <Text style={styles.user}>{error}</Text> : <Loader light />}
        </Pressable>
      </SafeAreaView>
    );

  return (
    <GestureDetector gesture={pan}>
      <View style={styles.root} onAccessibilityEscape={close}>
        <StatusBar style="light" />
        {textOnly ? (
          <TextStory text={story.caption ?? ''} />
        ) : story.video ? (
          <StoryVideo
            uri={story.video}
            paused={paused}
            ready={() => setReady(true)}
            failed={failed}
          />
        ) : (
          <Image
            onLoad={() => setReady(true)}
            onError={failed}
            source={{ uri: story.image ?? '' }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={{ duration: 120, effect: 'cross-dissolve' }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {!textOnly && <View style={styles.dim} />}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
            <View style={styles.progresses}>
              {stories.map((item, idx) => (
                <PlaybackProgress
                  key={item.id}
                  complete={idx < index}
                  progress={idx === index ? progress : undefined}
                />
              ))}
            </View>
            <View style={styles.top}>
              <View style={styles.avatar}>
                <Avatar uri={story.author.avatar ?? ''} size={36} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.user}>{story.author.name}</Text>
                <Text style={styles.when}>
                  {[relativeTime(story.created_at), story.place].filter(Boolean).join(' · ')}
                </Text>
              </View>

              {!story.image && (
                <Pressable accessibilityLabel="Close story" onPress={close} style={styles.close}>
                  <Feather name="x" size={20} color="#FFFFFF" />
                </Pressable>
              )}
            </View>
            {replying || busy || confirm || !!error ? (
              <Pressable
                accessibilityLabel="Close reply"
                style={styles.tapRow}
                onPress={() => setReplying(false)}
              />
            ) : (
              <View style={styles.tapRow}>
                <Pressable
                  accessibilityLabel="Previous story"
                  onPress={retreat}
                  style={styles.tapSide}
                />
                <Pressable
                  accessibilityLabel="Next story"
                  onPress={advance}
                  style={styles.tapSide}
                />
              </View>
            )}
            <View style={styles.captionWrap}>
              {!!notice && <Text style={styles.user}>{notice}</Text>}
              {!!error && (
                <Pressable onPress={reset}>
                  <Text style={styles.user}>{error} Retry</Text>
                </Pressable>
              )}
              {confirm && (
                <View style={styles.actions}>
                  <Pressable onPress={() => setConfirm(false)}>
                    <Text style={styles.user}>Cancel</Text>
                  </Pressable>
                  <Pressable onPress={() => act('delete')}>
                    <Text style={styles.user}>Delete permanently</Text>
                  </Pressable>
                </View>
              )}
              {!textOnly && (
                <Text style={[styles.caption, captionDirection(story.caption)]}>
                  {story.caption}
                </Text>
              )}
              {busy && replying && <SendingPreview body={draft} />}
              <View style={styles.actions}>
                {story.owned ? (
                  <Pressable
                    accessibilityLabel="Delete story"
                    style={styles.close}
                    onPress={() => setConfirm(true)}
                  >
                    <Feather name="trash-2" color="white" size={20} />
                  </Pressable>
                ) : replying ? (
                  <View style={styles.reply}>
                    <GrowingTextInput
                      minHeight={38}
                      maxHeight={118}
                      autoFocus
                      editable={!busy}
                      maxLength={1000}
                      accessibilityLabel="Story reply"
                      value={busy ? '' : draft}
                      onChangeText={(value) => {
                        setReplyError('');
                        setDraft(value);
                      }}
                      placeholder="Write a reply"
                      placeholderTextColor="#ddd"
                      style={styles.replyText}
                    />
                    <Pressable
                      accessibilityLabel="Send reply"
                      disabled={busy || !draft.trim()}
                      onPress={submit}
                      style={styles.close}
                    >
                      <Feather name="send" color="#fff" size={20} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setReplying(true)}
                    style={styles.reply}
                  >
                    <Feather name="message-circle" size={18} color="#fff" />
                    <Text numberOfLines={1} style={styles.replyText}>
                      Reply to {story.author.name}
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: liked }}
                  accessibilityLabel={liked ? 'Unlike story' : 'Like story'}
                  disabled={busy}
                  onPress={() => act('like')}
                  style={styles.heart}
                >
                  <Ionicons
                    name={liked ? 'heart' : 'heart-outline'}
                    size={28}
                    color={liked ? '#FF3040' : '#fff'}
                  />
                </Pressable>
              </View>
              {replying && !!replyError && (
                <Text accessibilityRole="alert" style={styles.user}>
                  {replyError}
                </Text>
              )}
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#111915' },
  dim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.25)' },
  safe: { flex: 1, paddingHorizontal: 12 },
  progresses: { flexDirection: 'row', gap: 4, paddingTop: 7, minHeight: 13 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  avatar: { width: 39, height: 39, borderRadius: 20, padding: 1, backgroundColor: '#FFFFFF' },
  avatarImage: { width: '100%', height: '100%', borderRadius: 20 },
  user: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  when: { color: 'rgba(255,255,255,0.75)', fontSize: 9, marginTop: 3 },
  close: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  tapRow: { flex: 1, flexDirection: 'row' },
  tapSide: { flex: 1 },
  captionWrap: { paddingBottom: 9 },
  caption: {
    color: '#FFFFFF',
    fontSize: 15,
    lineHeight: 23,
    fontWeight: '500',
    maxWidth: 340,
    marginBottom: 18,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'flex-end' },
  heart: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center' },
  reply: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    minHeight: 45,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.68)',
    borderRadius: 23,
    paddingRight: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  replyText: { color: '#FFFFFF', fontSize: 14, lineHeight: 20, paddingVertical: 9, flex: 1 },
});
