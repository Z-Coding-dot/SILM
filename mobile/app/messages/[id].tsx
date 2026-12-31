import { ChatActions } from '../../src/components/ui/ChatActions';
import { copy } from '../../src/components/ui/CopyableText';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SwipePhoto } from '../../src/components/ui/SwipePhoto';
import { chatTime, dayLabel } from '../../src/localization/time';
import { captionDirection } from '../../src/localization/captionDirection';
import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
import { Loader } from '../../src/components/ui/Loader';
import { ChatSkeleton } from '../../src/components/ui/Skeleton';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router, useTheme, useLocalSearchParams } from 'expo-router';
import {
  Alert,
  Share,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { useChat, type Message, type Quote } from '../../src/services/api/chat';
import { usePages, type PostRow } from '../../src/services/api/posts.api';
import type { Reel } from '../../src/services/api/reels.api';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

function ReplyQuote({
  quote,
  peer,
  jump,
}: {
  quote: Quote;
  peer: string;
  jump: (id: string) => void;
}) {
  const colors = useColors();
  const { dark } = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel="Go to original message"
      onPress={() => jump(quote.id)}
      style={{
        backgroundColor: dark ? '#38403F' : '#E9EBEE',
        paddingVertical: 7,
        paddingHorizontal: 10,
        borderLeftWidth: 3,
        borderLeftColor: dark ? '#98DDB9' : '#418568',
        borderRadius: 9,
        marginBottom: 5,
        minWidth: 110,
      }}
    >
      <Text numberOfLines={1} style={{ fontSize: 12, fontWeight: '700', color: colors.brandDeep }}>
        {quote.mine ? 'You' : peer}
      </Text>
      <Text
        numberOfLines={2}
        style={[
          { fontSize: 13, lineHeight: 18, color: colors.ink },
          captionDirection(quote.body ?? ''),
        ]}
      >
        {quote.body || 'Attachment'}
      </Text>
    </Pressable>
  );
}

function ChatPhoto({
  uri,
  onOpen,
  onHold,
}: {
  uri: string;
  onOpen: () => void;
  onHold?: () => void;
}) {
  const { width } = useWindowDimensions();
  const [ratio, setRatio] = useState(1);
  const photoWidth = Math.min(230, width * 0.62, 340 * ratio);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="View full photo"
      onPress={onOpen}
      onLongPress={onHold}
    >
      <Image
        source={{ uri }}
        contentFit="contain"
        style={{ width: photoWidth, height: photoWidth / ratio }}
        onLoad={({ source }) => {
          if (source.width && source.height) setRatio(source.width / source.height);
        }}
      />
    </Pressable>
  );
}

function ReelAttachment({ id }: { id: string }) {
  const reel = usePages<Reel>('/reels/' + id, true, true).rows[0];
  if (!reel) return <Text style={{ color: '#FFF' }}>Reel unavailable</Text>;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={'Play reel by ' + reel.creator.name}
      onPress={() => router.push({ pathname: '/reels/[id]', params: { id } })}
      style={{ width: 174, marginBottom: 6, borderRadius: 10, overflow: 'hidden' }}
    >
      <Image source={{ uri: reel.thumbnailUri }} style={{ height: 128 }} contentFit="cover" />
      <View
        style={[
          StyleSheet.absoluteFill,
          { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
        ]}
      >
        <Feather name="play" color="#FFF" size={28} />
      </View>
    </Pressable>
  );
}

export default function ChatScreen() {
  const colors = useColors();
  const styles = useStyles();
  const list = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const positions = useRef(new Map<string, number>());
  const [jumpTarget, jump] = useState<string>();
  const [highlight, highlightMessage] = useState<string>();
  const showLatest = () => {
    if (!jumpTarget && !highlight) list.current?.scrollToEnd({ animated: false });
  };
  const { id, postId, reelId } = useLocalSearchParams<{
    id: string;
    postId?: string;
    reelId?: string;
  }>();
  const [selected, select] = useState<Message | null>(null);
  const input = useRef<React.ComponentRef<typeof GrowingTextInput>>(null);
  const [replying, setReplying] = useState(Boolean(postId || reelId));
  const chat = useChat(id, replying ? postId : undefined, replying ? reelId : undefined);
  const { peer: person, draft, history } = chat;
  const reel = usePages<Reel>('/reels/' + reelId, replying && !!reelId, true).rows[0];
  const post = usePages<PostRow>('/posts/' + postId, replying && !!postId, true).rows[0];
  const context = replying
    ? reelId
      ? 'Reel: ' + (reel?.caption ?? 'Private reply')
      : 'Post: ' + (post?.caption ?? 'Private reply')
    : '';
  const [openPhoto, setOpenPhoto] = useState<string | null>(null);
  const messages = [...history.rows].reverse();
  const { rows, cursor, loading, error: loadError, more } = history;
  const { setError } = chat;
  function reveal(target: string, y: number) {
    list.current?.scrollTo({ y: Math.max(0, y - 72), animated: true });
    highlightMessage(target);
    jump(undefined);
  }
  useEffect(() => {
    if (!jumpTarget || loading) return;
    if (!rows.some((row) => row.id === jumpTarget)) {
      if (cursor && !loadError) {
        void more();
        return;
      }
      const frame = requestAnimationFrame(() => {
        setError(loadError || 'Original message unavailable.');
        jump(undefined);
      });
      return () => cancelAnimationFrame(frame);
    }
    const frame = requestAnimationFrame(() => {
      const y = positions.current.get(jumpTarget);
      if (y !== undefined) {
        reveal(jumpTarget, y);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [jumpTarget, rows, loading, cursor, loadError, more, setError]);
  useEffect(() => {
    if (!highlight) return;
    const timer = setTimeout(() => highlightMessage(undefined), 2000);
    return () => clearTimeout(timer);
  }, [highlight]);
  if (!person)
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to messages"
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))}
            style={styles.back}
          >
            <Feather name="arrow-left" size={19} color={colors.ink} />
          </Pressable>
        </View>
        {chat.error ? (
          <Text style={[styles.hello, { padding: 20 }]} onPress={chat.retry}>
            {chat.error + ' Retry'}
          </Text>
        ) : (
          <ChatSkeleton />
        )}
      </SafeAreaView>
    );
  function confirmDelete(message: Message) {
    const title = 'Delete this message for both people?';
    if (Platform.OS === 'web') {
      if (window.confirm(title)) void chat.remove(message);
    } else
      Alert.alert(title, undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void chat.remove(message) },
      ]);
  }
  const send = async () => {
    if (await chat.send(chat.busy ? undefined : chat.photo)) setReplying(false);
  };
  const attachPhoto = async () => {
    if (
      Platform.OS !== 'web' &&
      !(await ImagePicker.requestMediaLibraryPermissionsAsync()).granted
    ) {
      Alert.alert(
        'Photo access needed',
        'Allow Karaktar to access your photos to share one in this conversation.',
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 1,
    });
    if (!result.canceled) {
      if (await chat.send(result.assets[0])) setReplying(false);
    }
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to messages"
            onPress={() => router.back()}
            style={styles.back}
          >
            <Feather name="arrow-left" size={19} color={colors.ink} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${person.name}'s profile`}
            onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}
            style={styles.profileLink}
          >
            <Avatar uri={person.avatar ?? ''} size={40} />
            <View style={styles.person}>
              <Text style={styles.name}>{person.name}</Text>
              <Text
                style={[styles.status, !chat.online && !chat.typing && { color: colors.secondary }]}
              >
                {chat.typing ? 'Typing…' : chat.online ? 'Online' : 'Offline'}
              </Text>
            </View>
          </Pressable>
          <Pressable
            onPress={() => router.push({ pathname: '/user/[id]', params: { id: person.id } })}
            style={styles.action}
          >
            <Feather name="user" size={18} color={colors.ink} />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={styles.messages}
          keyboardShouldPersistTaps="handled"
          ref={list}
          style={{ flex: 1 }}
          onLayout={showLatest}
          onContentSizeChange={
            messages.length <= 40 || chat.busy || !history.loading ? showLatest : undefined
          }
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {history.error ? (
            <Text onPress={history.refresh} style={styles.hello}>
              {history.error} Retry
            </Text>
          ) : history.loading ? (
            messages.length ? (
              <Loader />
            ) : (
              <ChatSkeleton />
            )
          ) : history.cursor ? (
            <Text onPress={history.more} style={styles.hello}>
              Earlier messages
            </Text>
          ) : (
            !messages.length && (
              <Text style={styles.hello}>A good conversation starts anywhere.</Text>
            )
          )}
          {messages.map((message, index) => (
            <Fragment key={message.id}>
              {(!index ||
                dayLabel(messages[index - 1].created_at) !== dayLabel(message.created_at)) && (
                <View style={styles.day}>
                  <View style={styles.dayLine} />
                  <Text style={styles.dayLabel}>{dayLabel(message.created_at)}</Text>
                  <View style={styles.dayLine} />
                </View>
              )}
              <View
                testID={highlight === message.id ? 'reply-target' : undefined}
                onLayout={(e) => {
                  const y = e.nativeEvent.layout.y;
                  positions.current.set(message.id, y);
                  if (jumpTarget === message.id) reveal(message.id, y);
                }}
                style={[
                  styles.bubbleWrap,
                  message.mine && styles.mineWrap,
                  highlight === message.id && { borderRadius: 16, boxShadow: '0 0 0 3px #D9AE48' },
                ]}
              >
                <Pressable
                  onLongPress={() => select(message)}
                  style={
                    message.attachments.length
                      ? styles.photoGroup
                      : [styles.bubble, message.mine ? styles.mineBubble : styles.theirBubble]
                  }
                >
                  {message.reply_to && (
                    <ReplyQuote quote={message.reply_to} peer={person.name} jump={jump} />
                  )}
                  {message.reel_id && <ReelAttachment id={message.reel_id} />}
                  {message.post_id && (
                    <Text
                      style={styles.bubbleText}
                      onPress={() =>
                        router.push({ pathname: '/post/[id]', params: { id: message.post_id! } })
                      }
                    >
                      View post
                    </Text>
                  )}
                  {message.story_id && <Text style={styles.bubbleText}>Story reply</Text>}
                  {message.attachments.map((a) => (
                    <ChatPhoto
                      onHold={() => select(message)}
                      key={a.url}
                      uri={a.url}
                      onOpen={() => setOpenPhoto(a.url)}
                    />
                  ))}
                  {message.body && (
                    <Text
                      style={[
                        styles.bubbleText,
                        captionDirection(message.body),
                        message.mine && !message.attachments.length && { color: '#FFF' },
                      ]}
                    >
                      {message.body}
                    </Text>
                  )}
                </Pressable>
                <Text style={styles.time}>
                  {chatTime(message.created_at)}
                  {message.mine && message.read_at ? ' · Read' : ''}
                </Text>
              </View>
            </Fragment>
          ))}
          {chat.busy && (
            <View style={[styles.bubbleWrap, styles.mineWrap]} accessibilityLabel="Sending message">
              <View style={chat.photo ? styles.photoGroup : [styles.bubble, styles.mineBubble]}>
                {chat.sendingQuote && (
                  <ReplyQuote quote={chat.sendingQuote} peer={person.name} jump={jump} />
                )}
                {chat.photo && (
                  <ChatPhoto uri={chat.photo.uri} onOpen={() => setOpenPhoto(chat.photo!.uri)} />
                )}
                {!!chat.sending && (
                  <Text
                    style={[
                      styles.bubbleText,
                      captionDirection(chat.sending),
                      !chat.photo && { color: '#fff' },
                    ]}
                  >
                    {chat.sending}
                  </Text>
                )}
              </View>
              <Feather name="clock" size={12} color={colors.secondary} style={{ marginTop: 4 }} />
            </View>
          )}
          {chat.queue.map(({ body, quote }, i) => (
            <View key={i} style={[styles.bubbleWrap, styles.mineWrap]}>
              <View style={[styles.bubble, styles.mineBubble]}>
                {quote && <ReplyQuote quote={quote} peer={person.name} jump={jump} />}
                <Text style={[styles.bubbleText, captionDirection(body), { color: '#fff' }]}>
                  {body}
                </Text>
              </View>
              <Text style={styles.time}>Queued</Text>
            </View>
          ))}
        </ScrollView>
        {chat.quote && (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingTop: 8,
            }}
          >
            <View style={{ flex: 1 }}>
              <ReplyQuote quote={chat.quote} peer={person.name} jump={jump} />
            </View>
            <Pressable
              accessibilityLabel="Cancel reply"
              onPress={() => chat.setQuote()}
              style={{ padding: 14 }}
            >
              <Feather name="x" size={18} color={colors.secondary} />
            </Pressable>
          </View>
        )}
        {context ? (
          <View
            style={{
              backgroundColor: colors.brandSoft,
              padding: 12,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
            }}
          >
            {reel ? (
              <Pressable
                accessibilityLabel="Play original reel"
                onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}
              >
                <Image
                  source={{ uri: reel.thumbnailUri }}
                  style={{ width: 36, height: 48, borderRadius: 6 }}
                />
              </Pressable>
            ) : (
              <Feather name="corner-up-left" size={16} color={colors.brandDeep} />
            )}
            <Text numberOfLines={2} style={{ flex: 1, color: colors.ink, fontSize: 12 }}>
              {context}
            </Text>
            <Pressable
              accessibilityLabel="Cancel private reply"
              hitSlop={10}
              onPress={() => setReplying(false)}
            >
              <Feather name="x" size={19} color={colors.ink} />
            </Pressable>
          </View>
        ) : null}
        {!!chat.error && (
          <Text
            style={{ color: colors.error }}
            onPress={() => {
              chat.retry();
              void history.refresh();
            }}
          >
            {chat.error} Refresh
          </Text>
        )}
        {chat.photo && !chat.busy && (
          <Text style={styles.name} onPress={() => chat.setPhoto(undefined)}>
            Photo ready · Remove
          </Text>
        )}
        <View style={styles.composer}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add photo"
            disabled={chat.busy}
            onPress={() => attachPhoto().catch(() => chat.setError('Could not open photos.'))}
            style={styles.attach}
          >
            <Feather name="plus" size={18} color={colors.brand} />
          </Pressable>
          <GrowingTextInput
            ref={input}
            maxHeight={164}
            autoFocus={!!context}
            value={draft}
            onChangeText={chat.change}
            placeholder="Write a message…"
            placeholderTextColor={colors.muted}
            style={styles.input}
            maxLength={1000}
          />
          <Pressable
            accessibilityLabel="Send message"
            onPress={send}
            disabled={!draft.trim() && (chat.busy || !chat.photo)}
            style={[styles.send, !draft.trim() && !chat.photo && { opacity: 0.45 }]}
          >
            <Feather name="arrow-up" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
        {!!chat.bodyError && (
          <Text accessibilityRole="alert" style={{ color: colors.fieldError }}>
            {chat.bodyError}
          </Text>
        )}
      </KeyboardAvoidingView>
      {selected && (
        <ChatActions
          title={selected.body || 'Attachment'}
          close={() => select(null)}
          actions={[
            {
              label: 'Reply',
              icon: 'corner-up-left',
              run: () => {
                chat.setQuote({ id: selected.id, mine: selected.mine, body: selected.body });
                requestAnimationFrame(() => input.current?.focus());
              },
            },
            !!selected.body && {
              label: 'Copy',
              icon: 'copy',
              run: () => void copy(selected.body!),
            },
            !!selected.body && {
              label: 'Share',
              icon: 'share',
              run: () =>
                void Share.share({ message: selected.body! }).catch(() =>
                  chat.setError('Unable to share.'),
                ),
            },
            selected.mine && {
              label: 'Delete for everyone',
              icon: 'trash-2',
              danger: true,
              run: () => confirmDelete(selected),
            },
          ]}
        />
      )}
      <Modal visible={!!openPhoto} animationType="fade" onRequestClose={() => setOpenPhoto(null)}>
        <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#080B09' }}>
          {openPhoto && <SwipePhoto uri={openPhoto} onClose={() => setOpenPhoto(null)} />}
        </GestureHandlerRootView>
      </Modal>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    minHeight: 59,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.glass,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  profileLink: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  back: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  person: { flex: 1 },
  name: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  status: { color: colors.brand, fontSize: 12, marginTop: 3 },
  action: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  messages: {
    paddingHorizontal: 17,
    paddingTop: 20,
    paddingBottom: 28,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  day: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 14,
    marginBottom: 6,
  },
  dayLine: { height: StyleSheet.hairlineWidth, flex: 1, backgroundColor: colors.line },
  dayLabel: {
    fontSize: 12,
    color: colors.secondary,
    fontWeight: '600',
    backgroundColor: colors.canvasAlt,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: 'hidden',
  },
  hello: { color: colors.muted, fontSize: 10, textAlign: 'center', marginBottom: 17 },
  bubbleWrap: { alignSelf: 'flex-start', maxWidth: '82%', marginTop: 11 },
  mineWrap: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  photoGroup: { gap: 6 },
  bubble: { borderRadius: 17, paddingVertical: 10, paddingHorizontal: 13 },
  theirBubble: { backgroundColor: colors.surface, borderBottomLeftRadius: 5 },
  mineBubble: { backgroundColor: colors.brand, borderBottomRightRadius: 5 },
  bubbleText: { color: colors.ink, fontSize: 14, lineHeight: 20 },
  time: { color: colors.muted, fontSize: 11, marginTop: 4, marginHorizontal: 3 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 18,
    paddingTop: 9,
    paddingBottom: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    backgroundColor: colors.glass,
  },
  attach: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    lineHeight: 20,
    borderRadius: radius.lg,
    backgroundColor: colors.canvas,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.ink,
    fontSize: 15,
  },
  send: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
