import { ChatActions } from '../../src/components/ui/ChatActions';
import { copy } from '../../src/components/ui/CopyableText';
import { useOnlinePeers } from '../../src/services/api/presence';
import { inboxTime } from '../../src/localization/time';
import { Loader } from '../../src/components/ui/Loader';
import { RowsSkeleton } from '../../src/components/ui/Skeleton';
import { useEffect, useRef, useCallback, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { usePages, type Person, usePeople } from '../../src/services/api/posts.api';
import { useLive } from '../../src/services/api/live';
import { request } from '../../src/services/api/client';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';
type Thread = {
  id: string;
  peer: Person;
  last_body: string | null;
  unread: number;
  updated_at: string;
};

export default function MessagesScreen() {
  const colors = useColors();
  const styles = useStyles();
  const [selected, select] = useState<Thread | null>(null);
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);
  const inbox = usePages<Thread>('/conversations?q=' + encodeURIComponent(term));
  const online = useOnlinePeers(inbox.rows.map((row) => row.peer.id));
  const { people, failed } = usePeople(query);
  const connection = useLive('user', (event) => {
    if (event === 'connected' || event === 'notification.created') void inbox.reconcile();
  });
  const current = useRef(inbox.reconcile);
  useEffect(() => {
    current.current = inbox.reconcile;
  });
  useFocusEffect(
    useCallback(() => {
      if (connection === 'live') return;
      const timer = setInterval(() => void current.current(), 5000);
      return () => clearInterval(timer);
    }, [connection]),
  );
  function confirmArchive(id: string, name: string) {
    const title = 'Archive chat with ' + name + '?';
    if (Platform.OS === 'web') {
      if (window.confirm(title)) void archive(id);
    } else
      Alert.alert(title, undefined, [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Archive', onPress: () => void archive(id) },
      ]);
  }
  async function archive(id: string) {
    try {
      setError('');
      inbox.setRows((old) => old.filter((t) => t.id !== id));
      await request('/conversations/' + id + '/archive', { method: 'PUT' });
      void inbox.reconcile();
    } catch {
      void inbox.reconcile();
      setError('Could not archive. Try again.');
    }
  }
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {selected && (
        <ChatActions
          title={selected.peer.name}
          close={() => select(null)}
          actions={[
            {
              label: 'Open chat',
              icon: 'message-circle',
              run: () =>
                router.push({ pathname: '/messages/[id]', params: { id: selected.peer.id } }),
            },
            {
              label: 'View profile',
              icon: 'user',
              run: () => router.push({ pathname: '/user/[id]', params: { id: selected.peer.id } }),
            },
            !!selected.last_body && {
              label: 'Copy latest message',
              icon: 'copy',
              run: () => void copy(selected.last_body!),
            },
            {
              label: 'Archive chat',
              icon: 'archive',
              run: () => confirmArchive(selected.id, selected.peer.name),
            },
          ]}
        />
      )}
      <ScreenHeader back title="Messages" subtitle="Good conversations, close by" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.search}>
          <Feather name="search" size={16} color={colors.secondary} />
          <TextInput
            maxLength={100}
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="Search people"
            placeholder="Search by name or username"
            placeholderTextColor={colors.secondary}
            underlineColorAndroid="transparent"
            style={styles.input}
          />
        </View>
        {failed && (
          <Text style={{ color: colors.fieldError, marginTop: 8 }}>Unable to load people.</Text>
        )}
        <View style={styles.peopleRow}>
          <Text style={styles.section}>Your people</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 14 }}
          >
            {people.map((user) => (
              <Pressable
                key={user.id}
                style={styles.person}
                accessibilityRole="button"
                accessibilityLabel={`Message ${user.name}`}
                onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}
              >
                <View style={styles.storyAvatar}>
                  <Avatar uri={user.avatar} size={48} />
                  {online.has(user.id) && <View style={styles.online} />}
                </View>
                <Text style={styles.personName}>{user.name.split(' ')[0]}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
        <View style={styles.listHeading}>
          <Text style={styles.section}>Conversations</Text>
        </View>
        {!!error && <Text style={{ color: colors.error }}>{error}</Text>}
        {inbox.loading ? (
          inbox.rows.length ? (
            <Loader />
          ) : (
            <RowsSkeleton />
          )
        ) : inbox.error ? (
          <Text style={styles.noteText} onPress={inbox.refresh}>
            {inbox.error} Retry
          </Text>
        ) : (
          !inbox.rows.length && <Text style={styles.noteText}>No conversations yet.</Text>
        )}
        {inbox.rows.map(({ peer: user, id, last_body, unread, updated_at }) => {
          return (
            <Pressable
              key={id}
              onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}
              accessibilityRole="button"
              accessibilityLabel={'Open chat with ' + user.name}
              accessibilityHint="Long press for chat actions"
              onLongPress={() => select({ id, peer: user, last_body, unread, updated_at })}
              style={styles.conversation}
            >
              <View>
                <Avatar uri={user.avatar ?? ''} size={50} />
                {online.has(user.id) && <View accessibilityLabel="Online" style={styles.online} />}
              </View>
              <View style={styles.convoCopy}>
                <Text numberOfLines={1} style={[styles.name, unread > 0 && { fontWeight: '700' }]}>
                  {user.name}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.preview, unread > 0 && { color: colors.ink, fontWeight: '600' }]}
                >
                  {last_body ?? 'Open conversation'}
                </Text>
              </View>
              <View pointerEvents="none" style={styles.right}>
                <Text style={styles.time}>{inboxTime(updated_at)}</Text>
                {(unread ?? 0) > 0 && (
                  <View style={styles.unread}>
                    <Text style={styles.unreadText}>{unread}</Text>
                  </View>
                )}
              </View>
            </Pressable>
          );
        })}
        {inbox.cursor && !inbox.loading && (
          <Text onPress={inbox.more} style={styles.noteText}>
            More conversations
          </Text>
        )}
        <View style={styles.note}>
          <Feather name="heart" size={16} color={colors.brand} />
          <Text style={styles.noteText}>A kind hello can make someone’s day.</Text>
        </View>
        <View style={{ height: 70 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 20, paddingTop: 9, paddingBottom: 35 },
  search: {
    minHeight: 48,
    borderRadius: 13,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingVertical: 12,
    textAlignVertical: 'center',
    color: colors.ink,
    fontSize: 15,
  },
  peopleRow: { marginTop: 25 },
  section: { color: colors.ink, fontSize: 14, fontWeight: '600', marginBottom: 13 },
  person: { alignItems: 'center', width: 58, gap: 5 },
  storyAvatar: { position: 'relative' },
  online: {
    position: 'absolute',
    width: 11,
    height: 11,
    right: 0,
    bottom: 0,
    borderRadius: 6,
    backgroundColor: '#49A879',
    borderWidth: 2,
    borderColor: colors.canvas,
  },
  personName: { color: colors.secondary, fontSize: 9 },
  listHeading: {
    marginTop: 27,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  conversation: {
    minHeight: 75,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
  },
  convoCopy: { flex: 1, minWidth: 0 },
  name: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  preview: { color: colors.secondary, fontSize: 13, marginTop: 4 },
  right: { alignItems: 'flex-end', gap: 7 },
  time: { color: colors.secondary, fontSize: 11 },
  unread: {
    paddingHorizontal: 5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 13,
    borderRadius: radius.md,
    backgroundColor: colors.brandSoft,
    marginTop: 23,
  },
  noteText: { color: colors.brandDeep, fontSize: 10 },
}));
