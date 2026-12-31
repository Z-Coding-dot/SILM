import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
import { REEL_CAPTION_LIMIT } from '../../src/types/reel';
import { PhotoCrop, type Crop } from '../../src/components/PhotoCrop';
import { LocationPicker } from '../../src/components/LocationPicker';
import {
  uploadImage,
  uploadVideo,
  VideoProcessingError,
  waitForVideo,
  discardUpload,
} from '../../src/services/api/media.api';
import { request } from '../../src/services/api/client';
import { dismissNotice, published, usePublication } from '../../src/store/publication';
import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { VideoView, useVideoPlayer } from 'expo-video';
import { router } from 'expo-router';
import { Avatar } from '../../src/components/Avatar';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { ScreenHeader } from '../../src/components/ui/ScreenHeader';
import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

function VideoPreview({ uri }: { uri: string }) {
  const styles = useStyles();
  const player = useVideoPlayer(uri, (instance) => {
    instance.muted = true;
    instance.loop = true;
  });
  return <VideoView player={player} style={styles.preview} contentFit="cover" nativeControls />;
}

export default function CreatePostScreen() {
  const colors = useColors();
  const viewport = useWindowDimensions();
  const styles = useStyles();
  const [postDraft, setPostDraft] = useState('');
  const [reelDraft, setReelDraft] = useState('');
  const [images, setImages] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const crops = useRef(new Map<string, { read: () => Crop }>());
  const [error, setError] = useState('');
  const [progress, setProgress] = useState('');
  const lock = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, string>());
  const keys = useRef({ post: '', reel: '' });
  const signed = useSocialStore((s) => s.isAuthenticated);
  const clear = (kind: string) => {
    for (const [key, id] of cache.current)
      if (key.startsWith(kind + ':')) {
        void discardUpload(id);
        cache.current.delete(key);
      }
  };
  useEffect(
    () => () => {
      controller.current?.abort();
      clear('post');
      clear('reel');
    },
    [],
  );
  const alert = (_title: string, message: string) => setError(message);
  const [publishing, setPublishing] = useState(false);
  const [video, setVideo] = useState<ImagePicker.ImagePickerAsset & { durationMs: number }>();
  const [contentType, setContentType] = useState<'Photo post' | 'Video reel'>('Photo post');
  const isReel = contentType === 'Video reel';
  const caption = isReel ? reelDraft : postDraft;
  const setCaption = isReel ? setReelDraft : setPostDraft;
  const [place, setPlace] = useState('');
  const [audience, setAudience] = useState<'Everyone' | 'Followers'>('Everyone');
  const avatarUri = useSocialStore((state) => state.avatarUri);
  const displayName = useSocialStore((state) => state.displayName);

  useEffect(
    () =>
      useSocialStore.subscribe((next, prev) => {
        if (prev.isAuthenticated && !next.isAuthenticated) {
          controller.current?.abort();
          cache.current.clear();
          keys.current = { post: '', reel: '' };
          setImages([]);
          setVideo(undefined);
          setPostDraft('');
          setReelDraft('');
          setPlace('');
          setError('');
        }
      }),
    [],
  );
  const chooseImage = async () => {
    setError('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert('Photo access needed', 'Allow Karaktar to access your photos to add one to a post.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 10 - images.length,
      orderedSelection: true,
      allowsEditing: false,
      quality: 1,
    });
    if (!result.canceled) {
      if (result.assets.some((a) => !a.width || !a.height)) {
        setError('Choose photos with valid dimensions.');
        return;
      }
      if (images.length + result.assets.length > 10) {
        setError('Choose up to ten photos.');
        return;
      }
      setImages((old) => [
        ...old,
        ...result.assets.filter((a) => !old.some((b) => b.uri === a.uri)),
      ]);
    }
  };
  const publish = async () => {
    if (!signed) {
      router.push('/(auth)/sign-in');
      return;
    }
    if (lock.current) return;
    if (isReel && !video) return setError('Select a video to share.');
    if (!isReel && !caption.trim() && !images.length)
      return setError('Write a caption or choose a photo before sharing.');
    const photos: { asset: ImagePicker.ImagePickerAsset; rect: Crop }[] = [];
    if (!isReel)
      for (const asset of images) {
        const rect = crops.current.get(asset.uri)?.read();
        if (!rect) return setError('Photo is not ready yet.');
        photos.push({ asset, rect });
      }
    dismissNotice();
    lock.current = true;
    setPublishing(true);
    setError('');
    const abort = new AbortController();
    controller.current = abort;
    const kind = isReel ? 'reel' : 'post';
    const used = new Set<string>();
    const upload = async (key: string, send: () => Promise<string>) => {
      const name = kind + ':' + key;
      used.add(name);
      const saved = cache.current.get(name);
      if (saved) return saved;
      const id = await send();
      if (abort.signal.aborted) {
        void discardUpload(id);
        throw new Error('Canceled');
      }
      cache.current.set(name, id);
      return id;
    };
    try {
      keys.current[kind] ||= randomUUID();
      const common = {
        caption: caption.trim(),
        place: place.trim() || null,
        client_id: keys.current[kind],
      };
      router.navigate('/(tabs)');
      let id: string;
      if (isReel && video) {
        const report = (label: string, percent: number | null = null) => {
          if (!abort.signal.aborted) usePublication.setState({ reelUpload: { label, percent } });
        };
        setProgress('Uploading video…');
        report('Uploading reel', 0);
        const video_id = await upload('video:' + video.uri, () =>
          uploadVideo(video, 'reel', {
            signal: abort.signal,
            onProgress: (percent) =>
              report(percent === 100 ? 'Finishing upload' : 'Uploading reel', percent),
          }),
        );
        setProgress('Processing video…');
        report('Processing reel');
        try {
          await waitForVideo(video_id, abort.signal);
        } catch (error) {
          if (error instanceof VideoProcessingError)
            cache.current.delete('reel:video:' + video.uri);
          throw error;
        }
        report('Publishing reel');
        const { data } = await request<{ data: { id: string } }>('/reels', {
          signal: abort.signal,
          method: 'POST',
          body: { ...common, video_id },
        });
        id = data.id;
      } else {
        const media_ids: string[] = [];
        let photo_ratio: number | undefined;
        for (const { asset, rect } of photos) {
          photo_ratio ??= rect.width / rect.height;
          setProgress('Uploading photo ' + (media_ids.length + 1) + ' of ' + images.length + '…');
          media_ids.push(
            await upload(JSON.stringify([asset.uri, rect]), () => uploadImage(asset, 'post', rect)),
          );
        }
        setProgress('Sharing…');
        const { data } = await request<{ data: { id: string } }>('/posts', {
          signal: abort.signal,
          method: 'POST',
          body: { ...common, audience, media_ids, photo_ratio },
        });
        id = data.id;
      }
      if (abort.signal.aborted) return;
      for (const name of used) cache.current.delete(name);
      clear(kind);
      keys.current[kind] = '';
      setPlace('');
      setCaption('');
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (isReel) setVideo(undefined);
      else {
        setImages([]);
        setAudience('Everyone');
      }
      published(kind, id);
    } catch (e) {
      if (!abort.signal.aborted) {
        setError(e instanceof Error ? e.message : 'Could not publish. Please retry.');
        usePublication.setState({ notice: { action: 'edit', kind } });
      }
    } finally {
      if (isReel) usePublication.setState({ reelUpload: null });
      lock.current = false;
      setPublishing(false);
      setProgress('');
    }
  };
  const chooseVideo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      alert('Video access needed', 'Allow Karaktar to access your library to create a Reel.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: false,
      quality: 1,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    // Some Android pickers omit duration. FFprobe validates every uploaded video.
    const duration = asset.duration ?? 0;
    setVideo({ ...asset, durationMs: Number.isFinite(duration) ? Math.max(0, duration) : 0 });
  };

  const pick = (fn: () => Promise<void>) => () => {
    setError('');
    void fn().catch(() => setError('Unable to access your library. Please try again.'));
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <ScreenHeader
          back
          title="Create a post"
          subtitle="Share a moment with your community"
          style={{ flex: 1, minWidth: 0 }}
        />
        <Pressable
          disabled={publishing}
          accessibilityRole="button"
          onPress={publish}
          style={styles.topShare}
        >
          <Text style={styles.topShareText}>
            {!signed ? 'Sign in' : publishing ? 'Preparing...' : 'Share'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        pointerEvents={publishing ? 'none' : 'auto'}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.typeSelector}>
          {(['Photo post', 'Video reel'] as const).map((item) => (
            <Pressable
              key={item}
              accessibilityRole="button"
              accessibilityState={{ selected: contentType === item }}
              onPress={() => {
                setError('');
                setContentType(item);
              }}
              style={[styles.typeOption, contentType === item && styles.typeSelected]}
            >
              <Feather
                name={item === 'Photo post' ? 'image' : 'video'}
                size={14}
                color={contentType === item ? colors.brandDeep : colors.secondary}
              />
              <Text style={[styles.typeText, contentType === item && styles.typeTextActive]}>
                {item}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={styles.authorRow}>
          <Avatar uri={avatarUri} size={44} />
          <View>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.handle}>Sharing with the community</Text>
          </View>
        </View>
        <GrowingTextInput
          minHeight={98}
          maxHeight={180}
          value={caption}
          onChangeText={(value) => {
            setError('');
            setCaption(value);
          }}
          key={contentType}
          maxLength={isReel ? REEL_CAPTION_LIMIT : 5000}
          placeholder="What would you like to share?"
          placeholderTextColor="#9AA69D"
          style={styles.caption}
          accessibilityLabel={isReel ? 'Reel caption' : 'Post caption'}
        />
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: colors.error, paddingHorizontal: 16 }}>
            {error}
          </Text>
        )}
        {isReel && (
          <Text style={{ color: colors.secondary, textAlign: 'right', fontSize: 12 }}>
            {caption.length}/{REEL_CAPTION_LIMIT}
          </Text>
        )}
        {contentType === 'Video reel' ? (
          video ? (
            <View
              style={[
                styles.previewWrap,
                { height: viewport.height, width: viewport.width, marginHorizontal: -21 },
              ]}
            >
              <VideoPreview uri={video.uri} />
              {video.durationMs > 0 && (
                <View pointerEvents="none" style={styles.durationBadge}>
                  <Feather name="video" color="#FFF" size={12} />
                  <Text style={styles.durationText}>
                    {video.durationMs > 100000
                      ? 'First 1:40'
                      : Math.floor(video.durationMs / 60000) +
                        ':' +
                        String(Math.floor((video.durationMs % 60000) / 1000)).padStart(2, '0')}
                  </Text>
                </View>
              )}

              <Pressable
                accessibilityLabel="Remove video"
                onPress={() => {
                  setVideo(undefined);
                }}
                style={styles.remove}
              >
                <Feather name="x" color="#FFF" size={18} />
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={pick(chooseVideo)}
              style={styles.addPhoto}
            >
              <View style={styles.photoGlyph}>
                <Feather name="video" color={colors.brand} size={20} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.addPhotoTitle}>Choose a video</Text>
                <Text style={styles.addPhotoSub}>
                  Longer videos use the first 100 seconds · 512 MB max
                </Text>
              </View>
              <Feather name="plus" color={colors.brand} size={19} />
            </Pressable>
          )
        ) : (
          <>
            {images.map((image) => (
              <PhotoCrop
                key={image.uri}
                photo={image}
                ref={(handle) => {
                  if (handle) crops.current.set(image.uri, handle);
                  else crops.current.delete(image.uri);
                }}
                onRemove={() => setImages((old) => old.filter((a) => a.uri !== image.uri))}
              />
            ))}
            {images.length < 10 && (
              <Pressable
                accessibilityRole="button"
                onPress={pick(chooseImage)}
                style={styles.addPhoto}
              >
                <View style={styles.photoGlyph}>
                  <Feather name="image" color={colors.brand} size={20} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.addPhotoTitle}>Add a photo</Text>
                  <Text style={styles.addPhotoSub}>Choose a moment from your library</Text>
                </View>
                <Feather name="plus" color={colors.brand} size={19} />
              </Pressable>
            )}
          </>
        )}
        <Text style={styles.section}>
          {contentType === 'Photo post' ? 'Post details' : 'Reel details'}
        </Text>
        <LocationPicker value={place} onChange={setPlace} />
        {contentType === 'Photo post' && (
          <>
            <View style={styles.settingRow}>
              <View style={styles.settingIcon}>
                <Feather name="users" size={16} color={colors.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.settingTitle}>Audience</Text>
                <Text style={styles.settingSub}>{audience}</Text>
              </View>
              <View style={styles.audiencePill}>
                {(['Everyone', 'Followers'] as const).map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setAudience(item)}
                    style={[styles.audienceOption, audience === item && styles.audienceSelected]}
                  >
                    <Text
                      style={[
                        styles.audienceText,
                        audience === item && styles.audienceTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
            <View style={styles.tip}>
              <Feather name="sun" size={17} color={colors.gold} />
              <Text style={styles.tipText}>A small moment can bring people a little closer.</Text>
            </View>
          </>
        )}
        <PrimaryButton
          disabled={publishing}
          title={
            !signed
              ? 'Sign in'
              : publishing
                ? progress || 'Preparing…'
                : 'Share with your community'
          }
          onPress={publish}
          style={{ marginTop: 24, marginBottom: 8 }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  topShare: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    backgroundColor: colors.brandSoft,
    borderRadius: 11,
  },
  topShareText: { color: colors.brandDeep, fontSize: 11, fontWeight: '700' },
  content: { paddingHorizontal: 21, paddingTop: 15, paddingBottom: 25 },
  typeSelector: {
    flexDirection: 'row',
    backgroundColor: colors.canvasAlt,
    borderRadius: 13,
    padding: 3,
    marginBottom: 18,
  },
  typeOption: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  typeSelected: { backgroundColor: colors.surface },
  typeText: { color: colors.secondary, fontSize: 10, fontWeight: '500' },
  typeTextActive: { color: colors.brandDeep, fontWeight: '700' },
  authorRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  name: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  handle: { color: colors.muted, fontSize: 10, marginTop: 3 },
  caption: {
    textAlignVertical: 'top',
    color: colors.ink,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 18,
    paddingTop: 0,
  },
  addPhoto: {
    height: 86,
    borderWidth: 1,
    borderColor: '#DDE7DF',
    borderStyle: 'dashed',
    borderRadius: radius.md,
    backgroundColor: colors.glass,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
  },
  photoGlyph: {
    width: 39,
    height: 39,
    borderRadius: 13,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoTitle: { color: colors.ink, fontSize: 12, fontWeight: '600' },
  addPhotoSub: { color: colors.muted, fontSize: 10, marginTop: 3 },
  previewWrap: { borderRadius: radius.md, overflow: 'hidden', position: 'relative' },
  preview: { width: '100%', height: '100%' },
  durationBadge: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    flexDirection: 'row',
    gap: 5,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  durationText: { color: '#FFF', fontSize: 10, fontWeight: '700' },
  remove: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 33,
    height: 33,
    borderRadius: 17,
    backgroundColor: 'rgba(20,32,25,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: { color: colors.ink, fontSize: 15, fontWeight: '600', marginTop: 24, marginBottom: 5 },
  settingRow: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.line,
    gap: 11,
  },
  settingIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTitle: { color: colors.ink, fontSize: 11, fontWeight: '600' },
  settingSub: { color: colors.secondary, fontSize: 10, marginTop: 3 },
  change: { color: colors.brand, fontSize: 10, fontWeight: '600' },
  audiencePill: {
    flexDirection: 'row',
    backgroundColor: colors.canvasAlt,
    borderRadius: 10,
    padding: 2,
  },
  audienceOption: { paddingHorizontal: 8, paddingVertical: 6, borderRadius: 8 },
  audienceSelected: { backgroundColor: colors.surface },
  audienceText: { fontSize: 9, color: colors.secondary },
  audienceTextSelected: { color: colors.brandDeep, fontWeight: '600' },
  tip: {
    marginTop: 20,
    padding: 13,
    borderRadius: 13,
    backgroundColor: colors.goldSoft,
    flexDirection: 'row',
    gap: 9,
    alignItems: 'center',
  },
  tipText: { fontSize: 10, color: colors.secondary, flex: 1 },
}));
