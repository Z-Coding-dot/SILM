import { Loader } from './ui/Loader';
import { RowsSkeleton } from './ui/Skeleton';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Avatar } from './Avatar';
import { useColors } from '../theme/tokens';
import { usePages, type Person } from '../services/api/posts.api';
import { request } from '../services/api/client';

export function Connections({
  path,
  title,
  close,
}: {
  path: string;
  title: string;
  close: () => void;
}) {
  const colors = useColors();
  const page = usePages<Person>(path);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const blocked = path === '/me/blocks';
  const requests = path === '/me/follow-requests';
  async function change(id: string, accept = false) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await request(blocked ? '/users/' + id + '/block' : path + '/' + id, {
        method: accept ? 'PUT' : 'DELETE',
      });
      page.setRows((old) => old.filter((row) => row.id !== id));
    } catch {
      setError('Unable to update. Try again.');
    } finally {
      setBusy(false);
    }
  }
  const link = { color: colors.brand, padding: 10 };
  return (
    <Modal onRequestClose={close} animationType="slide">
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.brandSoft, padding: 20 }}>
        <View
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Text style={{ color: colors.ink, fontSize: 19, fontWeight: '700' }}>{title}</Text>
          <Text onPress={close} style={link}>
            Done
          </Text>
        </View>
        <ScrollView>
          {!!error && <Text style={{ color: colors.error }}>{error}</Text>}
          {page.rows.map((person) => (
            <View
              key={person.id}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 }}
            >
              <Pressable
                disabled={blocked}
                onPress={() => {
                  close();
                  router.push({ pathname: '/user/[id]', params: { id: person.id } });
                }}
                style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
              >
                <Avatar uri={person.avatar ?? ''} size={38} />
                <Text numberOfLines={1} style={{ color: colors.ink, flexShrink: 1 }}>
                  {person.name}
                </Text>
              </Pressable>
              {requests && (
                <Text disabled={busy} style={link} onPress={() => change(person.id, true)}>
                  Accept
                </Text>
              )}
              {(blocked || requests) && (
                <Text disabled={busy} style={link} onPress={() => change(person.id)}>
                  {blocked ? 'Unblock' : 'Decline'}
                </Text>
              )}
            </View>
          ))}
          {page.loading ? (
            page.rows.length ? (
              <Loader />
            ) : (
              <RowsSkeleton count={3} />
            )
          ) : page.error ? (
            <Text style={link} onPress={page.more}>
              {page.error} Retry
            </Text>
          ) : page.cursor ? (
            <Text style={link} onPress={page.more}>
              More
            </Text>
          ) : (
            !page.rows.length && <Text style={link}>No accounts here.</Text>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
