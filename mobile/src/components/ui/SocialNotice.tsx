import { createAudioPlayer } from 'expo-audio';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { invalidateChange } from '../../services/api/screenCache';
import { useLive } from '../../services/api/live';
import { dismissNotice, usePublication } from '../../store/publication';
import { useSocialStore } from '../../store/useSocialStore';
import { useColors } from '../../theme/tokens';

export function SocialNotice() {
  const player = useRef<ReturnType<typeof createAudioPlayer> | null>(null);
  useEffect(() => {
    const audio = createAudioPlayer(require('../../../assets/sounds/incoming.wav'));
    player.current = audio;
    return () => {
      player.current = null;
      audio.remove();
    };
  }, []);
  const lastMessage = useRef<string | undefined>(undefined);
  const signed = useSocialStore((s) => s.isAuthenticated);
  const notice = usePublication((s) => s.notice);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  useLive(signed ? 'user' : null, (event, data) => {
    if (
      event === 'notification.created' &&
      (data.kind === 'message' || data.kind === 'story_reply') &&
      data.id &&
      data.id !== lastMessage.current
    ) {
      invalidateChange('/conversations/unread');
      lastMessage.current = data.id;
      const chime = player.current;
      if (chime && AppState.currentState === 'active')
        void chime
          .seekTo(0)
          .then(() => chime.play())
          .catch(() => {});
      return;
    }
    if (event !== 'notification.created' || !['post', 'reel'].includes(data.target_type ?? ''))
      return;
    const item = data.target_type === 'reel' ? 'Reel' : 'post';
    const message =
      data.kind === 'like'
        ? 'Someone liked your ' + item + '.'
        : data.kind === 'comment'
          ? 'Someone commented on your ' + item + '.'
          : data.kind === 'reply'
            ? 'Someone replied to your comment.'
            : '';
    if (message && !usePublication.getState().notice)
      usePublication.setState({ notice: { action: 'activity', message } });
  });
  useEffect(() => {
    if (!signed) {
      dismissNotice();
      return;
    }
    if (!notice || notice.action === 'edit') return;
    const timer = setTimeout(dismissNotice, 6000);
    return () => clearTimeout(timer);
  }, [signed, notice]);
  if (!signed || !notice) return null;
  const failed = notice.action === 'edit';
  const item = notice.action === 'activity' ? '' : notice.kind === 'reel' ? 'Reel' : 'post';
  const message =
    notice.action === 'activity'
      ? notice.message
      : failed
        ? 'Could not confirm your ' + item + '.'
        : 'Your ' + item + ' is live.';
  const open = () => {
    dismissNotice();
    if (notice.action === 'edit') return router.navigate('/(tabs)/create');
    if (notice.action === 'activity') return router.navigate('/(tabs)/notifications');
    router.push({
      pathname: notice.kind === 'reel' ? '/reels/[id]' : '/post/[id]',
      params: { id: notice.id },
    });
  };
  return (
    <View
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        bottom: insets.bottom + 82,
        alignSelf: 'center',
        width: '92%',
        maxWidth: 430,
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.line,
        borderRadius: 18,
        flexDirection: 'row',
        alignItems: 'center',
        elevation: 6,
        boxShadow: '0 4px 20px rgba(0,0,0,0.13)',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          failed
            ? 'Review upload'
            : notice.action === 'activity'
              ? message + ' View activity'
              : 'View published ' + item
        }
        onPress={open}
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 16,
          paddingLeft: 16,
        }}
      >
        <Feather
          name={failed ? 'alert-circle' : notice.action === 'activity' ? 'bell' : 'check-circle'}
          size={20}
          color={failed ? colors.fieldError : colors.brand}
        />
        <Text style={{ flex: 1, fontWeight: '600', color: colors.ink }}>{message}</Text>
        <Text style={{ fontWeight: '700', color: colors.brandDeep }}>
          {failed ? 'Review' : 'View'}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Dismiss banner"
        onPress={dismissNotice}
        style={{ padding: 14 }}
      >
        <Feather name="x" size={17} color={colors.secondary} />
      </Pressable>
    </View>
  );
}
