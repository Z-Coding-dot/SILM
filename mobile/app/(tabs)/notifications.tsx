import { relativeTime } from '../../src/localization/time';
import { Loader } from '../../src/components/ui/Loader';
import { RowsSkeleton } from '../../src/components/ui/Skeleton';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useState, useRef } from 'react';
import { useLive } from '../../src/services/api/live';
import { request } from '../../src/services/api/client';
import { type Person, type PostRow, usePages } from '../../src/services/api/posts.api';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

type Activity = {
  id: string;
  kind: string;
  user: Person;
  target_type: string;
  target_id: string;
  created_at: string;
  read: boolean;
  relationship: PostRow['relationship'];
};
const labels: Record<string, string> = {
  follow: 'started following you',
  follow_request: 'requested to follow you',
  follow_accepted: 'accepted your follow request',
  like: 'liked your',
  comment: 'commented on your',
  reply: 'replied to your comment',
  mention: 'mentioned you in a',
  message: 'sent you a message',
  story_like: 'liked your story',
  story_reply: 'replied to your story',
};
export default function NotificationsScreen() {
  const colors = useColors();
  const styles = useStyles();
  const page = usePages<Activity>('/notifications');
  const [error, setError] = useState('');
  const lock = useRef(false);
  const unreadCount = page.unread;
  useLive('user', (event) => {
    if (event === 'connected' || event === 'notification.created') void page.reconcile();
  });
  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Try again.');
    } finally {
      lock.current = false;
    }
  };
  const markRead = (item?: Activity) =>
    run(async () => {
      if (!item || !item.read) {
        const { data } = await request<{ data: { unread: number } }>(
          item ? '/notifications/' + item.id + '/read' : '/notifications/read-all',
          { method: 'PUT' },
        );
        page.setUnread(data.unread);
        page.setRows((old) =>
          old.map((n) => (!item || n.id === item.id ? { ...n, read: true } : n)),
        );
      }
      if (!item) return;
      const id = item.target_id;
      switch (item.target_type) {
        case 'reel':
          router.push({ pathname: '/reels/[id]', params: { id } });
          break;
        case 'story':
          router.push({ pathname: '/stories/[id]', params: { id } });
          break;
        case 'post':
          router.push({ pathname: '/post/[id]', params: { id } });
          break;
        case 'conversation':
          router.push({ pathname: '/messages/[id]', params: { id: item.user.id, thread: id } });
          break;
        default:
          router.push({ pathname: '/user/[id]', params: { id: item.user.id } });
      }
    });
  const follow = (n: Activity) =>
    run(async () => {
      const { data } = await request<{ data: { state: Activity['relationship'] } }>(
        '/users/' + n.user.id + '/follow',
        { method: n.relationship === 'none' ? 'PUT' : 'DELETE' },
      );
      page.setRows((rows) =>
        rows.map((x) => (x.user.id === n.user.id ? { ...x, relationship: data.state } : x)),
      );
    });
  const resolve = (n: Activity, accept: boolean) =>
    run(async () => {
      await request('/me/follow-requests/' + n.user.id, { method: accept ? 'PUT' : 'DELETE' });
      await page.refresh();
    });
  const remove = (n: Activity) =>
    run(async () => {
      await request('/notifications/' + n.id, { method: 'DELETE' });
      page.setRows((old) => old.filter((x) => x.id !== n.id));
      if (!n.read) page.setUnread((x) => Math.max(0, x - 1));
    });
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Activity" subtitle="A little love from your community" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.today}>
          <Text style={styles.section}>Recent</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: unreadCount === 0 }}
            disabled={unreadCount === 0}
            onPress={() => markRead()}
            style={styles.unread}
          >
            <Feather name={unreadCount ? 'check' : 'check-circle'} size={12} color={colors.brand} />
            <Text style={styles.unreadText}>{unreadCount ? 'Mark all read' : 'All caught up'}</Text>
          </Pressable>
        </View>
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: colors.error }}>
            {error}
          </Text>
        )}
        {page.rows.map((n) => (
          <View key={n.id} style={[styles.item, !n.read && styles.unreadItem]}>
            <Pressable
              accessibilityLabel={
                n.kind === 'published'
                  ? 'Open published ' + n.target_type
                  : 'Open ' + n.kind + ' from ' + n.user.name
              }
              onPress={() => markRead(n)}
              style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 }}
            >
              <View style={styles.avatarWrap}>
                <Avatar uri={n.user.avatar ?? ''} size={48} />
                <View style={[styles.badge, n.kind.includes('like') && styles.likeBadge]}>
                  <Feather
                    name={
                      n.kind === 'published'
                        ? 'check'
                        : n.kind.includes('follow')
                          ? 'user-plus'
                          : n.kind.includes('like')
                            ? 'heart'
                            : n.kind === 'mention'
                              ? 'at-sign'
                              : 'message-circle'
                    }
                    size={11}
                    color="#fff"
                  />
                </View>
              </View>
              <View style={styles.copy}>
                <Text style={styles.message}>
                  {n.kind === 'published' ? (
                    n.target_type === 'reel' ? (
                      'Your Reel is live.'
                    ) : (
                      'Your post is live.'
                    )
                  ) : (
                    <>
                      <Text style={styles.person}>{n.user.name} </Text>
                      {labels[n.kind] ?? 'interacted with you'}
                      {['like', 'comment', 'mention'].includes(n.kind) ? ' ' + n.target_type : ''}
                    </>
                  )}
                </Text>
                <Text style={styles.time}>{relativeTime(n.created_at)}</Text>
              </View>
            </Pressable>
            {n.kind === 'follow' && (
              <Pressable onPress={() => follow(n)} style={styles.followTag}>
                <Text style={styles.followTagText}>
                  {n.relationship === 'none'
                    ? 'Follow back'
                    : n.relationship === 'pending'
                      ? 'Requested'
                      : 'Following'}
                </Text>
              </Pressable>
            )}
            {n.kind === 'follow_request' ? (
              <View style={{ gap: 3 }}>
                {['Accept', 'Decline'].map((label) => (
                  <Pressable
                    key={label}
                    style={styles.followTag}
                    onPress={() => resolve(n, label === 'Accept')}
                  >
                    <Text style={styles.followTagText}>{label}</Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Pressable
                accessibilityLabel="Dismiss notification"
                hitSlop={8}
                onPress={() => remove(n)}
              >
                <Feather name="x" size={16} color={colors.secondary} />
              </Pressable>
            )}
          </View>
        ))}
        <View style={styles.footer}>
          {page.loading ? (
            page.rows.length ? (
              <Loader />
            ) : (
              <RowsSkeleton />
            )
          ) : page.error || page.cursor ? (
            <Pressable
              onPress={
                page.error === 'Sign in to continue.'
                  ? () => router.push('/(auth)/sign-in')
                  : page.more
              }
            >
              <Text style={styles.footerText}>{page.error || 'Load more'}</Text>
            </Pressable>
          ) : (
            <Text style={styles.footerText}>
              {!page.rows.length
                ? 'No activity yet'
                : unreadCount
                  ? unreadCount + ' unread'
                  : 'You’re all caught up'}
            </Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { paddingHorizontal: 18, paddingTop: 22, paddingBottom: 100 },
  today: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 3,
    marginBottom: 7,
  },
  section: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  unread: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.brand },
  unreadText: { color: colors.secondary, fontSize: 10 },
  item: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderRadius: radius.md,
    marginTop: 8,
    paddingHorizontal: 12,
    gap: 11,
  },
  unreadItem: { backgroundColor: colors.surface },
  avatarWrap: { position: 'relative' },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 21,
    height: 21,
    borderRadius: 11,
    backgroundColor: colors.brand,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeBadge: { backgroundColor: colors.coral },
  copy: { flex: 1, paddingVertical: 10 },
  message: { color: colors.secondary, fontSize: 11, lineHeight: 16 },
  person: { color: colors.ink, fontWeight: '600' },
  time: { color: colors.muted, fontSize: 9, marginTop: 5 },
  followTag: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    backgroundColor: colors.brandSoft,
  },
  followTagText: { color: colors.brandDeep, fontSize: 9, fontWeight: '600' },
  postThumb: {
    width: 34,
    height: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brandSoft,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 28,
  },
  footerText: { color: colors.secondary, fontSize: 11 },
}));
