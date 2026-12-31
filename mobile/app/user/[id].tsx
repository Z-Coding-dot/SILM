import type { Reel } from '../../src/services/api/reels.api';
import { ViewBadge } from '../../src/components/ui/ViewBadge';
import { captionDirection } from '../../src/localization/captionDirection';
import { readScreen, saveScreen, screenRevision } from '../../src/services/api/screenCache';
import { Loader } from '../../src/components/ui/Loader';
import { GridSkeleton, RowsSkeleton } from '../../src/components/ui/Skeleton';
import { useCallback, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Redirect, useFocusEffect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { ImageStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { Connections } from '../../src/components/Connections';
import { request } from '../../src/services/api/client';
import { usePages, type PostRow, type Person } from '../../src/services/api/posts.api';
import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

export default function UserProfileScreen() {
  const colors = useColors();
  const styles = useStyles();
  const [gridWidth, setGridWidth] = useState(0);
  const side = Math.max(1, Math.floor((gridWidth - 10) / 3));
  const tileSize = gridWidth ? { width: side, height: Math.round(side / 0.85) } : undefined;
  const { id } = useLocalSearchParams<{ id: string }>();
  const signed = useSocialStore((s) => s.isAuthenticated);
  const handle = useSocialStore((s) => s.username);
  const path = '/users/' + id;
  type Profile = {
    data: Person;
    meta: {
      bio: string | null;
      location: string | null;
      followers: number;
      following: number;
      posts: number;
      relationship: PostRow['relationship'];
      can_view: boolean;
    };
  };
  const [profile, setProfile] = useState<Profile | undefined>(() => readScreen<Profile>(path));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<'none' | 'confirm' | 'sent'>('none');
  async function reportUser() {
    if (!signed) return router.push('/(auth)/sign-in');
    if (report === 'none') return setReport('confirm');
    if (busy || report === 'sent') return;
    setBusy(true);
    setError('');
    try {
      await request('/reports', { method: 'POST', body: { target_type: 'user', target_id: id } });
      setReport('sent');
    } catch {
      setError('Report failed. Try again.');
    } finally {
      setBusy(false);
    }
  }
  const [menu, setMenu] = useState(false);
  const [confirm, ask] = useState(false);
  const [list, open] = useState('');
  const [version, reload] = useState(0);
  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      setError('');
      if (version) setMenu(false);
      const cached = readScreen<Profile>(path);
      if (cached) {
        setProfile(cached);
        return;
      }
      const started = screenRevision();
      request<Profile>(path, { signal: controller.signal })
        .then((value) => {
          if (!controller.signal.aborted) {
            setProfile(value);
            saveScreen(path, value, started);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setProfile(undefined);
            setError('Profile unavailable. Tap to retry.');
          }
        });
      return () => controller.abort();
    }, [path, version]),
  );
  const visible = profile?.meta.can_view && profile.data.id === id;
  const reels = usePages<Reel>(path + '/reels', !!visible);
  const feed = usePages<PostRow>(path + '/posts', !!visible);
  if (!profile || profile.data.id !== id)
    return (
      <SafeAreaView style={styles.safe}>
        <Text
          style={styles.headerName}
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        >
          Back
        </Text>
        {error ? (
          <Text style={styles.emptyText} onPress={() => reload((x) => x + 1)}>
            {error}
          </Text>
        ) : (
          <View style={{ padding: 17 }}>
            <RowsSkeleton count={1} />
            <GridSkeleton />
          </View>
        )}
      </SafeAreaView>
    );
  const { data: person, meta } = profile;
  if (signed && handle === person.handle) return <Redirect href="/(tabs)/profile" />;
  const following = meta.relationship !== 'none';
  const posts = visible ? feed.rows : [];
  function message() {
    if (!signed) return router.push('/(auth)/sign-in');
    router.push({ pathname: '/messages/[id]', params: { id } });
  }
  async function change(block = false) {
    if (!signed) return router.push('/(auth)/sign-in');
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await request(path + (block ? '/block' : '/follow'), {
        method: block || !following ? 'PUT' : 'DELETE',
      });
      if (block) router.replace('/(tabs)/profile');
      else {
        if (following) setProfile(undefined);
        reload((x) => x + 1);
      }
    } catch {
      setError('Could not update this account. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Feather name="arrow-left" size={19} color={colors.ink} />
        </Pressable>
        <Text style={styles.headerName}>{person.handle}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Message ${person.name}`}
          onPress={message}
          style={styles.back}
        >
          <Feather name="message-circle" size={17} color={colors.ink} />
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.cover}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1100&q=85',
            }}
            contentFit="cover"
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.coverOverlay} />
        </View>
        <View style={styles.personTop}>
          <Avatar uri={person.avatar ?? ''} size={79} />
          <View style={styles.stats}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{meta.posts}</Text>
              <Text style={styles.statLabel}>posts</Text>
            </View>
            <Pressable
              disabled={!visible}
              onPress={() => (signed ? open('followers') : router.push('/(auth)/sign-in'))}
              style={styles.stat}
            >
              <Text style={styles.statNumber}>{meta.followers}</Text>
              <Text style={styles.statLabel}>followers</Text>
            </Pressable>
            <Pressable
              disabled={!visible}
              onPress={() => (signed ? open('following') : router.push('/(auth)/sign-in'))}
              style={styles.stat}
            >
              <Text style={styles.statNumber}>{meta.following}</Text>
              <Text style={styles.statLabel}>following</Text>
            </Pressable>
          </View>
        </View>
        <Text style={styles.name}>{person.name}</Text>
        <Text style={styles.handle}>@{person.handle}</Text>
        {!!meta.bio && <Text style={styles.bio}>{meta.bio}</Text>}
        {!!meta.location && (
          <View style={styles.place}>
            <Feather name="map-pin" size={12} color={colors.brand} />
            <Text style={styles.placeText}>{meta.location}</Text>
          </View>
        )}
        <View style={styles.actions}>
          <Pressable
            disabled={busy}
            onPress={() => change()}
            style={[styles.follow, following && styles.following]}
          >
            <Text style={[styles.followText, following && styles.followingText]}>
              {meta.relationship === 'pending' ? 'Requested' : following ? 'Following' : 'Follow'}
            </Text>
          </Pressable>
          <Pressable onPress={message} style={styles.message}>
            <Feather name="message-circle" size={14} color={colors.ink} />
            <Text style={styles.messageText}>Message</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Profile options"
            onPress={() => {
              setMenu(!menu);
              ask(false);
            }}
            style={styles.more}
          >
            <Feather name="more-horizontal" size={18} color={colors.ink} />
          </Pressable>
        </View>
        {!!list && <Connections path={path + '/' + list} title={list} close={() => open('')} />}
        {menu && (
          <View style={styles.actions}>
            <Text style={styles.messageText} onPress={() => router.push('/settings')}>
              Settings
            </Text>
            <Text
              style={{ color: colors.error }}
              onPress={() => (confirm ? change(true) : ask(true))}
            >
              {confirm ? 'Confirm block' : 'Block account'}
            </Text>
            <Text
              style={styles.messageText}
              disabled={busy || report === 'sent'}
              onPress={reportUser}
            >
              {report === 'none' ? 'Report' : report === 'confirm' ? 'Send report' : 'Reported'}
            </Text>
          </View>
        )}
        {!!error && <Text style={{ color: colors.error }}>{error}</Text>}
        <Text style={styles.section}>Posts</Text>
        <View style={styles.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
          {visible &&
            reels.rows.map((reel) => (
              <Pressable
                key={reel.id}
                style={[styles.tile, tileSize]}
                accessibilityLabel={'Play reel by ' + reel.creator.name}
                onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}
              >
                <Image
                  source={{ uri: reel.thumbnailUri }}
                  contentFit="cover"
                  style={styles.tileImage as ImageStyle}
                />
                <View
                  style={{
                    position: 'absolute',
                    right: 6,
                    top: 6,
                    padding: 4,
                    borderRadius: 10,
                    backgroundColor: 'rgba(0,0,0,0.55)',
                  }}
                >
                  <Feather name="play" color="#fff" size={12} />
                </View>
                <ViewBadge views={reel.views} />
              </Pressable>
            ))}
          {(posts.length ? posts : []).map((post) => (
            <Pressable
              key={post.id}
              onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}
              style={[styles.tile, tileSize]}
            >
              {post.image ? (
                <Image
                  source={{ uri: post.image }}
                  contentFit="cover"
                  style={styles.tileImage as ImageStyle}
                />
              ) : (
                <Text
                  style={[styles.textPost, { padding: 10 }, captionDirection(post.caption)]}
                  numberOfLines={3}
                >
                  {post.caption}
                </Text>
              )}
              <ViewBadge views={post.views} />
            </Pressable>
          ))}
        </View>
        {!visible ? (
          <Text style={styles.emptyText}>This account is private.</Text>
        ) : feed.error ? (
          <Text style={styles.emptyText} onPress={feed.more}>
            {feed.error} Retry
          </Text>
        ) : feed.loading ? (
          posts.length ? (
            <Loader />
          ) : (
            <GridSkeleton />
          )
        ) : feed.cursor ? (
          <Text onPress={feed.more} style={styles.emptyText}>
            More posts
          </Text>
        ) : (
          !reels.rows.length &&
          posts.length === 0 && (
            <View style={styles.empty}>
              <Feather name="image" color={colors.brand} size={20} />
              <Text style={styles.emptyText}>Their shared moments will appear here.</Text>
            </View>
          )
        )}
        {visible && (reels.cursor || reels.error) && (
          <Text style={styles.emptyText} onPress={reels.more}>
            {reels.error ? 'Retry reels' : 'More reels'}
          </Text>
        )}
        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  textPost: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    height: 51,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  headerName: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  content: { paddingHorizontal: 17, paddingBottom: 25 },
  cover: {
    height: 128,
    borderRadius: radius.lg,
    overflow: 'hidden',
    marginTop: 4,
    backgroundColor: colors.brandSoft,
  },
  coverOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(15,40,28,0.14)' },
  personTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -25,
    paddingHorizontal: 10,
  },
  stats: { flexDirection: 'row', gap: 18, marginTop: 30 },
  stat: { alignItems: 'center' },
  statNumber: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  statLabel: { color: colors.muted, fontSize: 8, marginTop: 2 },
  name: { color: colors.ink, fontSize: 19, fontWeight: '700', marginTop: 10 },
  handle: { color: colors.muted, fontSize: 10, marginTop: 2 },
  bio: { color: colors.secondary, fontSize: 11, lineHeight: 17, marginTop: 10, maxWidth: 320 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 7 },
  placeText: { color: colors.secondary, fontSize: 9 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 15 },
  follow: {
    flex: 1,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: colors.brand,
  },
  followText: { color: '#FFFFFF', fontSize: 10, fontWeight: '600' },
  following: { backgroundColor: colors.brandSoft },
  followingText: { color: colors.brandDeep },
  message: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },
  messageText: { color: colors.ink, fontSize: 10, fontWeight: '600' },
  more: {
    width: 39,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderRadius: 11,
  },
  section: { color: colors.ink, fontSize: 13, fontWeight: '600', marginTop: 24, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  tile: {
    width: '32.3%',
    aspectRatio: 0.85,
    borderColor: colors.line,
    borderWidth: 1,
    justifyContent: 'center',
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: colors.brandSoft,
  },
  tileImage: { width: '100%', height: '100%' },
  empty: { minHeight: 90, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { color: colors.secondary, fontSize: 10 },
}));
