import { useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { useChat } from '../../src/services/api/chat';
import { usePages, type PostRow } from '../../src/services/api/posts.api';
import type { Reel } from '../../src/services/api/reels.api';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

function ChatPhoto({ uri, onOpen }: { uri: string; onOpen: () => void }) {
  const { width } = useWindowDimensions();
  const [ratio, setRatio] = useState(1);
  const photoWidth = Math.min(230, width * 0.62, 340 * ratio);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="View full photo" onPress={onOpen}>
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
  const showLatest = () => list.current?.scrollToEnd({ animated: false });
  const { id, postId, reelId } = useLocalSearchParams<{
    id: string;
    postId?: string;
    reelId?: string;
  }>();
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
  if (!person)
    return (
      <SafeAreaView style={styles.safe}>
        <Text
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/messages'))}
          style={styles.name}
        >
          Back to messages
        </Text>
        <Text style={styles.hello} onPress={chat.retry}>
          {chat.error ? chat.error + ' Retry' : 'Loading conversation…'}
        </Text>
      </SafeAreaView>
    );
  const send = async () => {
    if (await chat.send(chat.photo)) setReplying(false);
  };
  const attachPhoto = async () => {
    if (
      Platform.OS !== 'web' &&
      !(await ImagePicker.requestMediaLibraryPermissionsAsync()).granted
    ) {
      Alert.alert(
        'Photo access needed',
        'Allow SILM to access your photos to share one in this conversation.',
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
              <Text style={styles.status}>
                {chat.typing
                  ? 'Typing…'
                  : chat.online
                    ? 'Online in chat'
                    : chat.state === 'live'
                      ? 'Connected'
                      : chat.state === 'connecting'
                        ? 'Connecting…'
                        : 'Offline'}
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
          onContentSizeChange={messages.length <= 40 ? showLatest : undefined}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <View style={styles.day}>
            <View style={styles.dayLine} />
            <Text style={styles.dayLabel}>{messages.length ? 'MESSAGES' : 'CHAT'}</Text>
            <View style={styles.dayLine} />
          </View>
          {history.error ? (
            <Text onPress={history.refresh} style={styles.hello}>
              {history.error} Retry
            </Text>
          ) : history.loading ? (
            <Text style={styles.hello}>Loading messages…</Text>
          ) : history.cursor ? (
            <Text onPress={history.more} style={styles.hello}>
              Earlier messages
            </Text>
          ) : (
            !messages.length && (
              <Text style={styles.hello}>A good conversation starts anywhere.</Text>
            )
          )}
          {messages.map((message) => (
            <View key={message.id} style={[styles.bubbleWrap, message.mine && styles.mineWrap]}>
              <View style={[styles.bubble, message.mine ? styles.mineBubble : styles.theirBubble]}>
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
                  <ChatPhoto key={a.url} uri={a.url} onOpen={() => setOpenPhoto(a.url)} />
                ))}
                {message.body && (
                  <Text style={[styles.bubbleText, message.mine && { color: '#FFF' }]}>
                    {message.body}
                  </Text>
                )}
              </View>
              <Text style={styles.time}>
                {new Date(message.created_at).toLocaleString()}
                {message.mine && message.read_at ? ' · Read' : ''}
              </Text>
            </View>
          ))}
        </ScrollView>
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
          <TextInput
            autoFocus={!!context}
            value={draft}
            editable={!chat.busy}
            onChangeText={chat.change}
            placeholder="Write a message…"
            placeholderTextColor={colors.muted}
            style={styles.input}
            multiline
            maxLength={1000}
            onSubmitEditing={send}
            submitBehavior="submit"
          />
          <Pressable
            accessibilityLabel="Send message"
            onPress={send}
            disabled={chat.busy || (!draft.trim() && !chat.photo)}
            style={[styles.send, !draft.trim() && !chat.photo && { opacity: 0.45 }]}
          >
            <Feather name="arrow-up" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      <Modal visible={!!openPhoto} animationType="fade" onRequestClose={() => setOpenPhoto(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: '#000' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close photo"
            onPress={() => setOpenPhoto(null)}
            style={{ alignSelf: 'flex-end', padding: 14 }}
          >
            <Feather name="x" color="#FFF" size={24} />
          </Pressable>
          {openPhoto && (
            <Image source={{ uri: openPhoto }} style={{ flex: 1 }} contentFit="contain" />
          )}
        </SafeAreaView>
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
  back: { width: 34, height: 38, alignItems: 'center', justifyContent: 'center' },
  person: { flex: 1 },
  name: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  status: { color: colors.brand, fontSize: 9, marginTop: 3 },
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
    marginBottom: 23,
  },
  dayLine: { height: 1, width: 30, backgroundColor: colors.line },
  dayLabel: { fontSize: 8, letterSpacing: 1.4, color: colors.muted, fontWeight: '700' },
  hello: { color: colors.muted, fontSize: 10, textAlign: 'center', marginBottom: 17 },
  bubbleWrap: { alignSelf: 'flex-start', maxWidth: '82%', marginTop: 11 },
  mineWrap: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { borderRadius: 17, paddingVertical: 10, paddingHorizontal: 13 },
  theirBubble: { backgroundColor: colors.surface, borderBottomLeftRadius: 5 },
  mineBubble: { backgroundColor: colors.brand, borderBottomRightRadius: 5 },
  bubbleText: { color: colors.ink, fontSize: 11, lineHeight: 16 },
  time: { color: colors.muted, fontSize: 8, marginTop: 4, marginHorizontal: 3 },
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
    minHeight: 40,
    maxHeight: 105,
    borderRadius: radius.lg,
    backgroundColor: colors.canvas,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.ink,
    fontSize: 11,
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
