import { StoryBackground, storyFontSize } from '../../src/components/TextStory';
import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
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
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import type { ImageStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { useSocialStore } from '../../src/store/useSocialStore';
import { useColors, createThemedStyles } from '../../src/theme/tokens';

function Preview({ uri }: { uri: string }) {
  const styles = useStyles();
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <VideoView
      player={player}
      surfaceType="textureView"
      nativeControls={false}
      contentFit="cover"
      style={styles.preview}
    />
  );
}
export default function CreateStoryScreen() {
  const colors = useColors();
  const styles = useStyles();
  const [image, setImage] = useState('');
  const [mode, setMode] = useState<'photo' | 'video' | 'text'>('photo');
  const video = mode === 'video';
  const textOnly = mode === 'text';
  const input = useRef<React.ComponentRef<typeof GrowingTextInput>>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reveal = () => scroll.current?.scrollToEnd({ animated: false });
  const picking = useRef(false);
  useEffect(() => {
    const shown = Keyboard.addListener('keyboardDidShow', reveal);
    return () => shown.remove();
  }, []);
  const [stage, setStage] = useState('');
  const job = useRef<AbortController | null>(null);
  const [caption, setCaption] = useState('');
  const [height, setHeight] = useState(208);
  const fontSize = textOnly
    ? Math.min(height < 190 ? 22 : 30, Math.round(storyFontSize(caption) * 0.83))
    : 17;
  const signed = useSocialStore((s) => s.isAuthenticated);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const asset = useRef<ImagePicker.ImagePickerAsset | null>(null);
  const upload = useRef<string | null>(null);
  const key = useRef('');
  const lock = useRef(false);
  function write() {
    if (lock.current || picking.current) return;
    if (!textOnly) {
      if (upload.current) void discardUpload(upload.current);
      asset.current = null;
      upload.current = null;
      key.current = randomUUID();
      setImage('');
      setMode('text');
      setError('');
    }
    requestAnimationFrame(() => input.current?.focus());
  }
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  useEffect(
    () => () => {
      job.current?.abort();
      if (upload.current) void discardUpload(upload.current);
    },
    [],
  );
  const pick = async (movie = false) => {
    if (lock.current || picking.current) return;
    picking.current = true;
    Keyboard.dismiss();
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow Karaktar to access your photos to share a story.');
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
        setMode(movie ? 'video' : 'photo');
        asset.current = result.assets[0];
        setImage(result.assets[0].uri);
      }
    } catch {
      setError('Unable to open your photo library.');
    } finally {
      picking.current = false;
    }
  };
  const share = async () => {
    if (lock.current) return;
    if (!signed) {
      router.push('/(auth)/sign-in');
      return;
    }
    if (textOnly && !caption.trim()) {
      setError('Write something before sharing.');
      input.current?.focus();
      return;
    }
    if (!textOnly && !asset.current) {
      setError('Choose a photo before sharing.');
      return;
    }
    Keyboard.dismiss();
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const controller = new AbortController();
      job.current = controller;
      if (asset.current && !textOnly) {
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
      }
      setStage('Sharing…');
      await request('/stories', {
        method: 'POST',
        signal: controller.signal,
        body: {
          client_id: key.current,
          media_id: textOnly ? undefined : upload.current,
          caption: caption.trim(),
        },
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
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={
          Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined
        }
      >
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          onLayout={() => {
            if (input.current?.isFocused()) reveal();
          }}
          onContentSizeChange={() => {
            if (input.current?.isFocused()) reveal();
          }}
          contentContainerStyle={styles.content}
        >
          <View style={styles.tabs}>
            {(['photo', 'video', 'text'] as const).map((type) => {
              const active = type === mode;
              return (
                <Pressable
                  key={type}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={type === 'text' ? 'Write text story' : 'Choose story ' + type}
                  disabled={busy}
                  onPress={() => (type === 'text' ? write() : pick(type === 'video'))}
                  style={({ pressed }) => [
                    styles.tab,
                    active && styles.selected,
                    pressed && { opacity: 0.72 },
                  ]}
                >
                  <Feather
                    name={type === 'text' ? 'type' : type === 'photo' ? 'image' : 'video'}
                    size={18}
                    color={active ? 'white' : colors.secondary}
                  />
                  <Text style={[styles.tabText, active && { color: 'white' }]}>
                    {type === 'photo' ? 'Photo' : type === 'video' ? 'Video' : 'Text'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View
            style={[styles.previewWrap, textOnly && { minHeight: 148 }]}
            onLayout={(e) => setHeight(e.nativeEvent.layout.height)}
          >
            {image ? (
              <>
                {video ? (
                  <Preview uri={image} />
                ) : (
                  <Image
                    source={{ uri: image }}
                    contentFit="cover"
                    style={styles.preview as ImageStyle}
                  />
                )}
                <Pressable disabled={busy} onPress={() => pick(video)} style={styles.change}>
                  <Feather name="refresh-cw" size={15} color="white" />
                  <Text style={styles.changeText}>{video ? 'Change video' : 'Change photo'}</Text>
                </Pressable>
              </>
            ) : (
              <Pressable
                disabled={busy}
                accessible={!textOnly}
                accessibilityLabel={textOnly ? 'Edit story text' : 'Choose a photo'}
                onPress={() => (textOnly ? write() : pick())}
                style={[styles.backdrop, !textOnly && styles.picker]}
              >
                {textOnly ? (
                  <StoryBackground />
                ) : (
                  <>
                    <View style={styles.pickerIcon}>
                      <Feather name="image" size={32} color={colors.brandDeep} />
                    </View>
                    <Text style={styles.pickerTitle}>Choose a photo</Text>
                    <View style={styles.pickButton}>
                      <Feather name="plus" size={17} color={colors.brandDeep} />
                      <Text style={styles.pickText}>Open photo library</Text>
                    </View>
                  </>
                )}
              </Pressable>
            )}
            {(textOnly || !!image) && (
              <>
                <View style={[styles.editor, !textOnly && styles.mediaEditor]}>
                  <GrowingTextInput
                    ref={input}
                    centered
                    minHeight={54}
                    maxHeight={Math.max(54, height - (textOnly ? 70 : 132))}
                    accessibilityLabel={textOnly ? 'Story text' : 'Story caption'}
                    onFocus={() => requestAnimationFrame(reveal)}
                    editable={!busy}
                    value={caption}
                    onChangeText={(value) => {
                      setCaption(value);
                      setError('');
                    }}
                    maxLength={160}
                    placeholder={textOnly ? 'Write your story…' : 'Add a few words…'}
                    placeholderTextColor="rgba(255,255,255,0.76)"
                    selectionColor="#9CF0C7"
                    cursorColor="white"
                    underlineColorAndroid="transparent"
                    style={{
                      fontSize,
                      borderRadius: 18,
                      ...(Platform.OS === 'web'
                        ? {
                            outlineColor: 'rgba(255,255,255,0.35)',
                            outlineWidth: 1,
                            outlineStyle: 'solid' as const,
                          }
                        : {}),
                      lineHeight: Math.round(fontSize * 1.25),
                      fontWeight: textOnly ? '700' : '600',
                      paddingVertical: textOnly
                        ? Math.round((54 - Math.round(fontSize * 1.25)) / 2)
                        : 16,
                      color: 'white',
                    }}
                  />
                </View>
                {!error && (
                  <Text pointerEvents="none" style={styles.counter}>
                    {caption.length}/160
                  </Text>
                )}
              </>
            )}
            {!!error && (
              <Text accessibilityRole="alert" style={[styles.error, { color: colors.fieldError }]}>
                {error}
              </Text>
            )}
          </View>
          <PrimaryButton
            disabled={busy}
            title={!signed ? 'Sign in' : busy ? stage : 'Share story'}
            onPress={share}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    minHeight: 58,
    gap: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { flex: 1, textAlign: 'center', color: colors.ink, fontSize: 19, fontWeight: '700' },
  content: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingBottom: 12,
    paddingTop: 8,
    gap: 14,
    width: '100%',
    maxWidth: 580,
    alignSelf: 'center',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: 18,
    padding: 4,
    gap: 3,
  },
  tab: {
    minHeight: 48,
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    paddingHorizontal: 4,
  },
  selected: { backgroundColor: colors.brand },
  tabText: { color: colors.secondary, fontWeight: '600', fontSize: 14, flexShrink: 1 },
  previewWrap: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 208,
    justifyContent: 'center',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#102A20',
  },
  preview: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  change: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    backgroundColor: 'rgba(10,23,16,.7)',
    paddingHorizontal: 14,
    minHeight: 44,
    borderRadius: 22,
  },
  changeText: { color: 'white', fontWeight: '600', fontSize: 14 },
  backdrop: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  picker: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  pickerIcon: {
    width: 68,
    height: 68,
    borderRadius: 23,
    backgroundColor: colors.brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickerTitle: { color: colors.ink, fontSize: 19, fontWeight: '700', marginTop: 14 },
  pickButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    minHeight: 44,
    borderRadius: 22,
    backgroundColor: colors.brandSoft,
    marginTop: 16,
  },
  pickText: { color: colors.brandDeep, fontSize: 14, fontWeight: '600' },
  editor: { marginHorizontal: 10 },
  mediaEditor: { borderRadius: 18, backgroundColor: 'rgba(10,23,16,0.58)' },
  counter: {
    position: 'absolute',
    bottom: 9,
    right: 14,
    color: 'white',
    backgroundColor: 'rgba(0,0,0,0.32)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 16,
    fontSize: 12,
  },
  error: {
    position: 'absolute',
    bottom: 8,
    marginHorizontal: 12,
    alignSelf: 'center',
    textAlign: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.surface,
    fontSize: 13,
  },
}));
