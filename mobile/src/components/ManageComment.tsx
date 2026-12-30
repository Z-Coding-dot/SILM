import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GrowingTextInput } from './ui/GrowingTextInput';
import { useColors } from '../theme/tokens';
import { captionDirection } from '../localization/captionDirection';
import { relativeTime } from '../localization/time';
import { request } from '../services/api/client';
import type { CommentRow } from '../services/api/posts.api';

export function ManageComment({
  item,
  reel = false,
  onReply,
  onChange,
}: {
  item: CommentRow;
  reel?: boolean;
  onReply: () => void;
  onChange: (saved: CommentRow | null) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<'view' | 'actions' | 'edit' | 'delete'>('view');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');
  const [replying, setReplying] = useState(false);
  function close() {
    if (!busy) setMode('view');
  }
  function open() {
    Keyboard.dismiss();
    setError('');
    setDraft(item.body);
    setMode('actions');
  }
  function reply() {
    close();
    if (Platform.OS === 'ios') setReplying(true);
    else requestAnimationFrame(onReply);
  }
  async function save() {
    if (busy || !item.owned || (mode === 'edit' && !draft.trim())) return;
    setBusy(true);
    setError('');
    try {
      const path = (reel ? '/reel-comments/' : '/comments/') + item.id;
      if (mode === 'delete') {
        await request(path, { method: 'DELETE' });
        onChange(null);
      } else {
        const { data } = await request<{ data: CommentRow }>(path, {
          method: 'PATCH',
          body: { body: draft.trim() },
        });
        onChange(data);
      }
      setMode('view');
    } catch {
      setError('Could not update comment. Try again.');
    } finally {
      setBusy(false);
    }
  }
  function action(
    label: string,
    icon: React.ComponentProps<typeof Feather>['name'],
    press: () => void,
    destructive = false,
    disabled = false,
  ) {
    const color = destructive ? colors.fieldError : colors.ink;
    return (
      <Pressable
        accessibilityRole="button"
        disabled={busy || disabled}
        onPress={press}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 14,
          paddingHorizontal: 14,
          minHeight: 52,
          borderRadius: 14,
          backgroundColor: pressed ? colors.canvasAlt : colors.surface,
          opacity: busy || disabled ? 0.45 : 1,
        })}
      >
        <Feather name={icon} size={19} color={color} />
        <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color }}>{label}</Text>
      </Pressable>
    );
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Hold for comment actions"
        accessibilityActions={[{ name: 'activate', label: 'Comment actions' }]}
        onAccessibilityAction={open}
        onLongPress={open}
        delayLongPress={400}
        style={({ pressed }) => ({
          flex: 1,
          minWidth: 0,
          minHeight: 44,
          borderRadius: 8,
          backgroundColor: pressed ? colors.canvasAlt : 'transparent',
        })}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: 13, color: colors.secondary }}>
            {item.author.name}
          </Text>
          <Text style={{ fontSize: 11, color: colors.secondary }}>
            {relativeTime(item.created_at)}
          </Text>
        </View>
        <Text
          style={[
            { fontSize: 14, lineHeight: 20, fontWeight: '500', color: colors.ink, marginTop: 3 },
            captionDirection(item.body),
          ]}
        >
          {item.body}
        </Text>
      </Pressable>
      <Modal
        visible={mode !== 'view'}
        transparent
        animationType="fade"
        onRequestClose={close}
        onDismiss={() => {
          if (replying) {
            setReplying(false);
            onReply();
          }
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{
            flex: 1,
            justifyContent: 'flex-end',
            backgroundColor: 'rgba(0,0,0,0.42)',
            paddingTop: insets.top + 12,
          }}
        >
          <Pressable
            accessibilityLabel="Dismiss comment actions"
            style={{ flex: 1 }}
            onPress={close}
          />
          <View
            style={{
              maxHeight: '92%',
              width: '100%',
              maxWidth: 540,
              alignSelf: 'center',
              backgroundColor: colors.surface,
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 16,
              paddingBottom: Math.max(insets.bottom, 16),
            }}
          >
            <View
              style={{
                height: 4,
                width: 38,
                borderRadius: 2,
                backgroundColor: colors.line,
                alignSelf: 'center',
                marginBottom: 14,
              }}
            />
            <ScrollView keyboardShouldPersistTaps="always" style={{ flexGrow: 0 }}>
              <Text
                style={{
                  color: colors.secondary,
                  fontSize: 14,
                  marginHorizontal: 14,
                  marginBottom: 6,
                }}
              >
                {mode === 'delete' ? 'Delete this comment?' : item.author.name}
              </Text>
              {mode === 'edit' ? (
                <GrowingTextInput
                  autoFocus
                  editable={!busy}
                  accessibilityLabel="Edit comment text"
                  value={draft}
                  onChangeText={setDraft}
                  maxLength={300}
                  style={{
                    color: colors.ink,
                    backgroundColor: colors.canvasAlt,
                    borderRadius: 12,
                    paddingVertical: 10,
                    fontSize: 16,
                  }}
                />
              ) : (
                <Text
                  numberOfLines={2}
                  style={[
                    {
                      color: colors.ink,
                      fontWeight: '500',
                      fontSize: 14,
                      lineHeight: 20,
                      marginHorizontal: 14,
                    },
                    captionDirection(item.body),
                  ]}
                >
                  {item.body}
                </Text>
              )}
              <View style={{ height: 1, backgroundColor: colors.line, marginVertical: 10 }} />
              {!!error && (
                <Text accessibilityRole="alert" style={{ color: colors.fieldError }}>
                  {error}
                </Text>
              )}
              {mode === 'actions' ? (
                <>
                  {action('Reply', 'corner-up-left', reply)}
                  {item.owned && action('Edit comment', 'edit-2', () => setMode('edit'))}
                  {item.owned && action('Delete comment', 'trash-2', () => setMode('delete'), true)}
                </>
              ) : mode === 'edit' ? (
                action('Save comment', 'check', save, false, !draft.trim())
              ) : (
                action('Confirm delete', 'trash-2', save, true)
              )}
              {action('Cancel', 'x', close)}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}
