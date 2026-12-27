import { useEffect, useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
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
import { communityUsers } from '../../src/data/feed';
import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

const EMPTY_MESSAGES: ReturnType<typeof useSocialStore.getState>['messages'][string] = [];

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
  const reel = useSocialStore((s) => s.reels.find((item) => item.id === id));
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
  const postCaption = useSocialStore((s) =>
    s.posts.find((p) => p.id === postId && p.author.id === id)?.caption,
  );
  const reel = useSocialStore((s) =>
    replying && !postId ? s.reels.find((r) => r.id === reelId && r.creator.id === id) : undefined,
  );
  const context = reel
    ? 'Reel: ' + (reel.caption || reel.creator.name).slice(0, 120)
    : replying && postCaption ? 'Post: ' + postCaption.slice(0, 120) : '';
  const person = communityUsers.find((user) => user.id === id);
  const [draft, setDraft] = useState('');
  const [openPhoto, setOpenPhoto] = useState<string | null>(null);
  const messages = useSocialStore((state) => state.messages[id] ?? EMPTY_MESSAGES);
  const sendMessage = useSocialStore((state) => state.sendMessage);
  const sendPhotoMessage = useSocialStore((state) => state.sendPhotoMessage);
  const markMessagesRead = useSocialStore((state) => state.markMessagesRead);
  useEffect(() => {
    if (person) markMessagesRead(id);
  }, [id, markMessagesRead, person]);
  if (!person) return <Redirect href="/messages" />;
  const send = () => {
    const content = draft.trim();
    if (!content) return;
    sendMessage(id, postId && context ? context + '\n' + content : content, reel?.id);
    setReplying(false);
    setDraft('');
  };
  const attachPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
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
      sendPhotoMessage(id, result.assets[0].uri, reel?.id);
      setReplying(false);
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
            <Avatar uri={person.avatar} size={40} />
            <View style={styles.person}>
              <Text style={styles.name}>{person.name}</Text>
              <Text style={styles.status}>Usually replies soon</Text>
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
          onContentSizeChange={showLatest}
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          <View style={styles.day}>
            <View style={styles.dayLine} />
            <Text style={styles.dayLabel}>TODAY</Text>
            <View style={styles.dayLine} />
          </View>
          <Text style={styles.hello}>A good conversation starts anywhere.</Text>
          {messages.map((message) => (
            <View key={message.id} style={[styles.bubbleWrap, message.mine && styles.mineWrap]}>
              <View style={[styles.bubble, message.mine ? styles.mineBubble : styles.theirBubble]}>
                {message.reelId && <ReelAttachment id={message.reelId} />}
                {message.image ? (
                  <ChatPhoto uri={message.image} onOpen={() => setOpenPhoto(message.image ?? null)} />
                ) : (
                  <Text style={[styles.bubbleText, message.mine && { color: '#FFFFFF' }]}>
                    {message.text}
                  </Text>
                )}
              </View>
              <Text style={styles.time}>{message.time}</Text>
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
                <Image source={{ uri: reel.thumbnailUri }} style={{ width: 36, height: 48, borderRadius: 6 }} />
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
        <View style={styles.composer}>
          <Pressable accessibilityLabel="Add photo" onPress={attachPhoto} style={styles.attach}>
            <Feather name="plus" size={18} color={colors.brand} />
          </Pressable>
          <TextInput
            autoFocus={!!context}
            value={draft}
            onChangeText={setDraft}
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
            disabled={!draft.trim()}
            style={[styles.send, !draft.trim() && { opacity: 0.45 }]}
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
