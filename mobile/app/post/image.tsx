import { Loader } from '../../src/components/ui/Loader';
import { SwipePhoto } from '../../src/components/ui/SwipePhoto';
import { readScreen, saveScreen, screenRevision } from '../../src/services/api/screenCache';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useEffect, useState } from 'react';
import { request } from '../../src/services/api/client';
import type { PostRow } from '../../src/services/api/posts.api';
import { useWindowDimensions, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
export default function PostImageViewer() {
  const { width, height } = useWindowDimensions();
  const [zoomed, setZoomed] = useState(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));
  const params = useLocalSearchParams<{
    postId?: string;
    uri?: string;
    images?: string;
    index?: string;
  }>();
  const postId = params.postId;
  const path = postId ? '/posts/' + encodeURIComponent(postId) : '';
  const [result, setResult] = useState<{ postId: string; retry: number; images: string[] } | null>(
    () => {
      const cached = readScreen<PostRow>(path);
      return cached && postId ? { postId, retry: 0, images: cached.images } : null;
    },
  );
  const [retry, setRetry] = useState(0);

  const remote =
    result && result.postId === postId && result.retry === retry ? result.images : null;
  const failed = remote?.length === 0;
  useEffect(() => {
    if (!postId || remote?.length || failed) return;
    const started = screenRevision();
    const controller = new AbortController();
    request<{ data: PostRow }>(path, {
      signal: controller.signal,
    })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          saveScreen(path, data, started);
          setResult({ postId, retry, images: data.images });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ postId, retry, images: [] });
      });
    return () => controller.abort();
  }, [postId, retry, path, remote, failed]);
  const images = useMemo(() => {
    if (postId) return remote ?? [];
    try {
      const parsed = params.images ? (JSON.parse(params.images) as string[]) : [];
      return parsed.length ? parsed : params.uri ? [params.uri] : [];
    } catch {
      return params.uri ? [params.uri] : [];
    }
  }, [params.images, params.uri, postId, remote]);
  const initialIndex = Math.max(0, Math.min(images.length - 1, Number(params.index ?? 0) || 0));
  return (
    <View style={styles.safe}>
      {!images.length ? (
        <SwipePhoto onClose={close}>
          <Pressable disabled={!failed} onPress={() => setRetry((x) => x + 1)}>
            {failed ? (
              <Text style={{ color: 'white', textAlign: 'center' }}>
                Unable to load photos. Try again.
              </Text>
            ) : (
              <Loader light />
            )}
          </Pressable>
        </SwipePhoto>
      ) : (
        <FlatList
          data={images}
          scrollEnabled={!zoomed}
          horizontal
          pagingEnabled
          initialScrollIndex={initialIndex}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          keyExtractor={(item, index) => `${index}-${item}`}
          renderItem={({ item }) => (
            <View style={{ width, height }}>
              <SwipePhoto uri={item} onZoom={setZoomed} onClose={close} />
            </View>
          )}
        />
      )}

      {!!images.length && (
        <Text pointerEvents="none" style={styles.hint}>
          {zoomed
            ? 'Double tap to reset'
            : images.length > 1
              ? 'Swipe to browse · Swipe up or down to close'
              : 'Double tap to zoom · Swipe up or down to close'}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#080B09', justifyContent: 'center' },
  hint: {
    position: 'absolute',
    bottom: 36,
    alignSelf: 'center',
    color: 'rgba(255,255,255,0.68)',
    fontSize: 11,
  },
});
