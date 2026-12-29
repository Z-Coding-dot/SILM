import { useEffect, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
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
  const [query, setQuery] = useState('');
  const [term, setTerm] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const t = setTimeout(() => setTerm(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);
  const inbox = usePages<Thread>('/conversations?q=' + encodeURIComponent(term));
  const { people, failed } = usePeople(query);
  useLive('user', (event) => {
    if (event === 'connected' || event === 'notification.created') void inbox.refresh();
  });
  async function archive(id: string) {
    try {
      setError('');
      await request('/conversations/' + id + '/archive', { method: 'PUT' });
      inbox.setRows((old) => old.filter((t) => t.id !== id));
    } catch {
      setError('Could not archive. Try again.');
    }
  }
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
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
            placeholder="Search people by name or username"
            placeholderTextColor={colors.muted}
            style={styles.input}
          />
          {failed && <Text style={{ color: colors.error }}>Unable to load people.</Text>}
        </View>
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
          <Text style={styles.noteText}>Loading conversations…</Text>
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
              key={user.id}
              onPress={() => router.push({ pathname: '/messages/[id]', params: { id: user.id } })}
              accessibilityRole="button"
              accessibilityLabel={'Open chat with ' + user.name}
              style={styles.conversation}
            >
              <Avatar uri={user.avatar ?? ''} size={50} />
              <View style={styles.convoCopy}>
                <Text style={styles.name}>{user.name}</Text>
                <Text numberOfLines={1} style={styles.preview}>
                  {last_body ?? 'Open conversation'}
                </Text>
              </View>
              <View style={styles.right}>
                <Text style={styles.time}>{new Date(updated_at).toLocaleDateString()}</Text>
                {(unread ?? 0) > 0 && (
                  <View style={styles.unread}>
                    <Text style={styles.unreadText}>{unread}</Text>
                  </View>
                )}
                <Pressable
                  accessibilityLabel={'Archive chat with ' + user.name}
                  onPress={(e) => {
                    e.stopPropagation();
                    void archive(id);
                  }}
                >
                  <Feather name="archive" size={18} color={colors.secondary} />
                </Pressable>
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
    height: 43,
    borderRadius: 13,
    paddingHorizontal: 12,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  input: { flex: 1, color: colors.ink, fontSize: 11 },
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
  convoCopy: { flex: 1 },
  name: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  preview: { color: colors.secondary, fontSize: 10, marginTop: 4 },
  right: { alignItems: 'flex-end', gap: 7 },
  time: { color: colors.muted, fontSize: 9 },
  unread: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: { color: '#FFFFFF', fontSize: 8, fontWeight: '700' },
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
