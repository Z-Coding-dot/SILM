import { VideoView, useVideoPlayer } from 'expo-video';
import { request } from '../../src/services/api/client';
import {
  uploadImage,
  discardUpload,
  uploadVideo,
  waitForVideo,
} from '../../src/services/api/media.api';
import { randomUUID } from 'expo-crypto';
import { useRef, useEffect, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import type { ImageStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

function Preview({ uri }: { uri: string }) {
  const styles = useStyles();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <VideoView player={player} nativeControls={false} contentFit="cover" style={styles.preview} />
  );
}
export default function CreateStoryScreen() {
  const colors = useColors();
  const styles = useStyles();
  const [image, setImage] = useState('');
  const [video, setVideo] = useState(false);
  const [stage, setStage] = useState('');
  const job = useRef<AbortController | null>(null);
  const [caption, setCaption] = useState('');
  const signed = useSocialStore((s) => s.isAuthenticated);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const asset = useRef<ImagePicker.ImagePickerAsset | null>(null);
  const upload = useRef<string | null>(null);
  const key = useRef('');
  const lock = useRef(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  useEffect(
    () => () => {
      job.current?.abort();
      if (upload.current) void discardUpload(upload.current);
    },
    [],
  );
  const pick = async (movie = false) => {
    if (lock.current) return;
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow SILM to access your photos to share a story.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: movie ? ['videos'] : ['images'],
        allowsEditing: !movie,
        aspect: [9, 16],
        quality: 0.9,
      });
      if (!result.canceled) {
        if (upload.current) void discardUpload(upload.current);
        upload.current = null;
        key.current = randomUUID();
        setVideo(movie);
        asset.current = result.assets[0];
        setImage(result.assets[0].uri);
      }
    } catch {
      setError('Unable to open your photo library.');
    }
  };
  const share = async () => {
    if (lock.current) return;
    if (!signed) {
      router.push('/(auth)/sign-in');
      return;
    }
    if (!asset.current) {
      setError('Choose a photo before sharing.');
      return;
    }
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const controller = new AbortController();
      job.current = controller;
      setStage('Uploading…');
      upload.current ??= video
        ? await uploadVideo(asset.current, 'story_video')
        : await uploadImage(asset.current, 'story');
      if (controller.signal.aborted) {
        void discardUpload(upload.current);
        return;
      }
      if (video) {
        setStage('Processing video…');
        await waitForVideo(upload.current, controller.signal);
      }
      setStage('Sharing…');
      await request('/stories', {
        method: 'POST',
        signal: controller.signal,
        body: { client_id: key.current, media_id: upload.current, caption: caption.trim() },
      });
      upload.current = null;
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to share story.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Close story creator"
          disabled={busy}
          onPress={close}
          style={styles.close}
        >
          <Feather name="x" size={19} color={colors.ink} />
        </Pressable>
        <Text style={styles.title}>Create story</Text>
        <View style={{ width: 44 }} />
      </View>
      {image ? (
        <View style={styles.previewWrap}>
          {video ? (
            <Preview uri={image} />
          ) : (
            <Image
              source={{ uri: image }}
              contentFit="cover"
              style={styles.preview as ImageStyle}
            />
          )}
          <Pressable disabled={busy} onPress={() => pick()} style={styles.change}>
            <Feather name="image" size={15} color="#FFFFFF" />
            <Text style={styles.changeText}>{video ? 'Use photo' : 'Change photo'}</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable disabled={busy} onPress={() => pick()} style={styles.picker}>
          <View style={styles.pickerIcon}>
            <Feather name="image" color={colors.brand} size={22} />
          </View>
          <Text style={styles.pickerTitle}>Choose a photo</Text>
          <Text style={styles.pickerSub}>A small moment from your day</Text>
          <View style={styles.pickButton}>
            <Feather name="plus" size={15} color={colors.brandDeep} />
            <Text style={styles.pickText}>Open photo library</Text>
          </View>
        </Pressable>
      )}
      <View style={styles.footer}>
        <Pressable
          accessibilityLabel="Choose story video"
          disabled={busy}
          onPress={() => pick(true)}
        >
          <Text style={styles.pickText}>{video ? 'Change video' : 'Choose a video'}</Text>
        </Pressable>
        <TextInput
          accessibilityLabel="Story caption"
          editable={!busy}
          value={caption}
          onChangeText={setCaption}
          maxLength={160}
          placeholder="Add a few words…"
          placeholderTextColor={colors.muted}
          style={styles.caption}
        />
        {!!error && (
          <Text accessibilityRole="alert" style={{ color: colors.error }}>
            {error}
          </Text>
        )}
        <PrimaryButton
          disabled={busy}
          title={!signed ? 'Sign in' : busy ? stage : 'Share story'}
          onPress={share}
          style={{ marginTop: 13 }}
        />
      </View>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    minHeight: 56,
    gap: 8,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, textAlign: 'center', color: colors.ink, fontSize: 14, fontWeight: '600' },
  picker: {
    flex: 1,
    margin: 14,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#D7E4D9',
    borderStyle: 'dashed',
    backgroundColor: colors.glass,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerIcon: {
    width: 53,
    height: 53,
    borderRadius: 19,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: { color: colors.ink, fontSize: 16, fontWeight: '600', marginTop: 14 },
  pickerSub: { color: colors.secondary, fontSize: 10, marginTop: 5 },
  pickButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: colors.brandSoft,
    marginTop: 17,
  },
  pickText: { color: colors.brandDeep, fontSize: 10, fontWeight: '600' },
  previewWrap: {
    flex: 1,
    marginHorizontal: 14,
    marginTop: 7,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surface,
  },
  preview: { width: '100%', height: '100%' },
  change: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    backgroundColor: 'rgba(20,30,24,0.6)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  changeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '600' },
  footer: { paddingHorizontal: 20, paddingTop: 13, paddingBottom: 8 },
  caption: {
    minHeight: 42,
    maxHeight: 60,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    color: colors.ink,
    fontSize: 11,
  },
}));
