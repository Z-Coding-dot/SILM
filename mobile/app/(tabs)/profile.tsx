import { ViewBadge } from '../../src/components/ui/ViewBadge';
import { captionDirection } from '../../src/localization/captionDirection';
import { readScreen, saveScreen, screenRevision } from '../../src/services/api/screenCache';
import { Loader } from '../../src/components/ui/Loader';
import { GridSkeleton } from '../../src/components/ui/Skeleton';
import { useCallback, useState } from 'react';
import { Connections } from '../../src/components/Connections';
import type { Reel } from '../../src/services/api/reels.api';
import { Feather } from '@expo/vector-icons';
import { request } from '../../src/services/api/client';
import { restoreAccount } from '../../src/services/api/auth.api';
import { usePages, type PostRow } from '../../src/services/api/posts.api';
import { useFocusEffect, router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

export default function ProfileScreen() {
  const colors = useColors();
  const styles = useStyles();
  const [gridWidth, setGridWidth] = useState(0);
  const side = Math.max(1, Math.floor((gridWidth - 8) / 3));
  const tileSize = gridWidth ? { width: side, height: Math.round(side / 0.85) } : undefined;
  const [tab, setTab] = useState<'Posts' | 'Saved' | 'Reposts'>('Posts');
  const name = useSocialStore((state) => state.displayName);
  const bio = useSocialStore((state) => state.bio);
  const avatarUri = useSocialStore((state) => state.avatarUri);
  const signedIn = useSocialStore((s) => s.isAuthenticated);
  const [id, setId] = useState('');
  const [list, open] = useState('');
  const [version, reload] = useState(0);
  const [stats, setStats] = useState<{
    followers: number;
    following: number;
    posts: number;
    location: string | null;
  } | null>(null);
  useFocusEffect(
    useCallback(() => {
      const cacheKey = 'profile:' + version;
      const started = screenRevision();
      const cached = readScreen<{ id: string; stats: NonNullable<typeof stats> }>(cacheKey);
      if (signedIn && cached) {
        setId(cached.id);
        setStats(cached.stats);
        return;
      }
      const controller = new AbortController();
      const signal = controller.signal;
      if (!signedIn) {
        setStats(null);
        setId('');
      }
      if (signedIn)
        void restoreAccount(signal)
          .then(async (a) => {
            if (a && !signal.aborted) {
              setId(a.id);
              const res = await request<{ meta: NonNullable<typeof stats> }>('/users/' + a.id, {
                signal,
              });
              if (!signal.aborted) {
                setStats(res.meta);
                saveScreen(cacheKey, { id: a.id, stats: res.meta }, started);
              }
            }
          })
          .catch(() => {
            if (!signal.aborted) setStats(null);
          });
      return () => controller.abort();
    }, [signedIn, version]),
  );
  const username = useSocialStore((state) => state.username);
  const clips = usePages<Reel>(
    tab === 'Posts' ? '/me/reels' : tab === 'Saved' ? '/me/bookmarks/reels' : '/me/reposts/reels',
    signedIn,
  );
  const reels = clips.rows;
  const {
    rows: shownPosts,
    loading,
    error,
    more,
    cursor,
  } = usePages<PostRow>('/me/' + (tab === 'Saved' ? 'bookmarks' : tab.toLowerCase()), signedIn);
  if (!signedIn)
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.empty}>
          <Text style={styles.name}>Your profile</Text>
          <Pressable style={styles.edit} onPress={() => router.push('/(auth)/sign-in')}>
            <Text style={styles.editText}>Sign in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.top}>
        <ScreenHeader title="Your profile" style={{ flex: 1, minWidth: 0 }} />
        <Pressable
          accessibilityLabel="Settings"
          onPress={() => router.push('/settings')}
          style={styles.settings}
        >
          <Feather name="settings" size={19} color={colors.ink} />
        </Pressable>
      </View>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <View style={styles.cover}>
          <Image
            source={{
              uri: 'https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?auto=format&fit=crop&w=1100&q=85',
            }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
          <View style={styles.coverWash} />
          {!!stats?.location && <Text style={styles.coverLabel}>{stats.location}</Text>}
        </View>
        <View style={styles.profileHead}>
          <View style={styles.avatarFrame}>
            <Avatar uri={avatarUri} size={88} />
          </View>
          <View style={styles.headActions}>
            <Pressable onPress={() => router.push('/profile/edit')} style={styles.edit}>
              <Feather name="edit-2" color={colors.brandDeep} size={14} />
              <Text style={styles.editText}>Edit profile</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} style={styles.more}>
              <Feather name="more-horizontal" color={colors.ink} size={18} />
            </Pressable>
          </View>
        </View>
        <View style={styles.identity}>
          <Text style={styles.name}>{name}</Text>
          <Text style={styles.handle}>@{username}</Text>
          <Text style={styles.bio}>{bio}</Text>
          {!!stats?.location && (
            <View style={styles.location}>
              <Feather name="map-pin" size={12} color={colors.brand} />
              <Text style={styles.locationText}>{stats.location}</Text>
            </View>
          )}
        </View>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{stats?.posts ?? '—'}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statLine} />
          <Pressable disabled={!id} onPress={() => open('followers')} style={styles.stat}>
            <Text style={styles.statValue}>{stats?.followers ?? '—'}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </Pressable>
          <View style={styles.statLine} />
          <Pressable disabled={!id} onPress={() => open('following')} style={styles.stat}>
            <Text style={styles.statValue}>{stats?.following ?? '—'}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </Pressable>
        </View>
        {!stats && (
          <Text style={styles.bio} onPress={() => reload((v) => v + 1)}>
            Refresh profile
          </Text>
        )}
        <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8 }}>
          <Text style={styles.editText} onPress={() => open('follow-requests')}>
            Follow requests
          </Text>
          <Text style={styles.editText} onPress={() => open('blocks')}>
            Blocked accounts
          </Text>
        </View>
        {!!list && (
          <Connections
            title={
              list === 'blocks'
                ? 'Blocked accounts'
                : list === 'follow-requests'
                  ? 'Follow requests'
                  : list
            }
            path={
              ['blocks', 'follow-requests'].includes(list)
                ? '/me/' + list
                : '/users/' + id + '/' + list
            }
            close={() => {
              open('');
              reload((v) => v + 1);
            }}
          />
        )}
        <View style={styles.tabs}>
          {(['Posts', 'Saved', 'Reposts'] as const).map((item) => (
            <Pressable
              key={item}
              onPress={() => setTab(item)}
              style={[styles.tab, tab === item && styles.tabActive]}
            >
              <Feather
                name={item === 'Posts' ? 'grid' : item === 'Reposts' ? 'repeat' : 'bookmark'}
                color={tab === item ? colors.brand : colors.muted}
                size={15}
              />
              <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </View>
        {!!clips.error && (
          <Text onPress={clips.more} style={styles.emptyText}>
            {clips.error} Retry
          </Text>
        )}
        {(loading || clips.loading) && !shownPosts.length && !reels.length ? (
          <View style={{ paddingHorizontal: 13, paddingTop: 10 }}>
            <GridSkeleton />
          </View>
        ) : error ? (
          <Pressable onPress={more}>
            <Text style={styles.emptyText}>{error}</Text>
          </Pressable>
        ) : shownPosts.length || reels.length ? (
          <View style={styles.grid} onLayout={(e) => setGridWidth(e.nativeEvent.layout.width)}>
            {reels.map((reel) => (
              <Pressable
                key={'reel-' + reel.id}
                accessibilityLabel={'Play reel by ' + reel.creator.name}
                style={[styles.gridItem, tileSize]}
                onPress={() => router.push({ pathname: '/reels/[id]', params: { id: reel.id } })}
              >
                <Image
                  source={{ uri: reel.thumbnailUri }}
                  style={styles.gridImage}
                  resizeMode="cover"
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
            {shownPosts.map((post) => (
              <Pressable
                key={post.id}
                onPress={() => router.push({ pathname: '/post/[id]', params: { id: post.id } })}
                style={[styles.gridItem, tileSize]}
              >
                {post.image ? (
                  <Image source={{ uri: post.image }} style={styles.gridImage} resizeMode="cover" />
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
        ) : tab === 'Reposts' ? (
          <Text style={styles.emptyText}>Posts and reels you repost will appear here.</Text>
        ) : (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Feather
                name={tab === 'Saved' ? 'bookmark' : 'image'}
                size={21}
                color={colors.brand}
              />
            </View>
            <Text style={styles.emptyTitle}>
              {tab === 'Saved' ? 'Nothing saved just yet' : 'Your first post is waiting'}
            </Text>
            <Text style={styles.emptyText}>
              {tab === 'Saved'
                ? 'Bookmark the moments you want to keep close.'
                : 'Share a small moment with your community.'}
            </Text>
            {tab === 'Posts' && (
              <Pressable onPress={() => router.navigate('/(tabs)/create')}>
                <Text style={styles.emptyLink}>Create a post</Text>
              </Pressable>
            )}
          </View>
        )}
        {clips.cursor && !clips.loading && (
          <Text onPress={clips.more} style={styles.editText}>
            More reels
          </Text>
        )}
        {(loading || clips.loading) && !!(shownPosts.length || reels.length) && <Loader />}
        <View style={{ height: 95 }} />
        {cursor && !loading && (
          <Pressable onPress={more}>
            <Text style={styles.editText}>Load more</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  textPost: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '700' },
  safe: { flex: 1, backgroundColor: colors.canvas },
  top: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  settings: {
    marginLeft: 'auto',
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: colors.surface,
  },
  content: { paddingBottom: 20 },
  cover: {
    height: 130,
    marginHorizontal: 13,
    marginTop: 6,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.brandSoft,
    justifyContent: 'flex-end',
    padding: 13,
  },
  coverWash: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(16,42,29,0.18)' },
  coverLabel: { color: '#FFFFFF', fontSize: 8, letterSpacing: 1.4, fontWeight: '700' },
  profileHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: -27,
    paddingHorizontal: 24,
  },
  avatarFrame: { padding: 4, borderRadius: 49, backgroundColor: colors.canvas },
  headActions: { flexDirection: 'row', gap: 8, marginTop: 37 },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brandSoft,
    paddingHorizontal: 12,
    height: 33,
    borderRadius: 11,
  },
  editText: { color: colors.brandDeep, fontSize: 10, fontWeight: '600' },
  more: {
    width: 34,
    height: 33,
    borderRadius: 11,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: { paddingHorizontal: 24, marginTop: 4 },
  name: { color: colors.ink, fontSize: 21, fontWeight: '700', letterSpacing: -0.5 },
  handle: { color: colors.muted, fontSize: 11, marginTop: 2 },
  bio: { color: colors.secondary, fontSize: 11, lineHeight: 17, marginTop: 10, maxWidth: 310 },
  location: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  locationText: { color: colors.secondary, fontSize: 10 },
  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginHorizontal: 18,
    marginTop: 18,
    paddingVertical: 13,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  statLabel: { color: colors.muted, fontSize: 9, marginTop: 3 },
  statLine: { width: 1, height: 24, backgroundColor: colors.line },
  tabs: {
    flexDirection: 'row',
    gap: 6,
    marginHorizontal: 20,
    marginTop: 18,
    borderBottomWidth: 1,
    borderColor: colors.line,
  },
  tab: {
    height: 39,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 15,
    borderBottomWidth: 2,
    borderColor: 'transparent',
  },
  tabActive: { borderColor: colors.brand },
  tabText: { color: colors.muted, fontSize: 10, fontWeight: '500' },
  tabTextActive: { color: colors.brandDeep, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginHorizontal: 13, paddingTop: 10 },
  gridItem: {
    width: '32.4%',
    aspectRatio: 0.85,
    borderColor: colors.line,
    borderWidth: 1,
    justifyContent: 'center',
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: colors.brandSoft,
  },
  gridImage: { width: '100%', height: '100%' },
  empty: { alignItems: 'center', paddingVertical: 42, paddingHorizontal: 30 },
  emptyIcon: {
    width: 47,
    height: 47,
    borderRadius: 17,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: { color: colors.ink, fontSize: 13, fontWeight: '600', marginTop: 12 },
  emptyText: { color: colors.secondary, fontSize: 10, marginTop: 5, textAlign: 'center' },
  emptyLink: { color: colors.brand, fontSize: 10, fontWeight: '600', marginTop: 11 },
}));
