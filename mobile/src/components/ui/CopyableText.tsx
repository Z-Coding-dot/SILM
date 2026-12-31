import { setStringAsync } from 'expo-clipboard';
import { useEffect, useRef } from 'react';
import { Platform, Text, TextInput, View, type TextProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import { useColors } from '../../theme/tokens';

type Notice = { message: string; reader: boolean };
const useCopyNotice = create<{ notice: Notice | null }>(() => ({ notice: null }));
let hide: ReturnType<typeof setTimeout> | undefined;
export async function copy(text: string, reader = false) {
  let copied = false;
  try {
    copied = await setStringAsync(text);
  } catch {
    /* Permission denied or clipboard unavailable. */
  }
  clearTimeout(hide);
  useCopyNotice.setState({ notice: { message: copied ? 'Copied' : 'Unable to copy', reader } });
  hide = setTimeout(() => useCopyNotice.setState({ notice: null }), 1500);
}

export function CopyNotice({ reader = false }: { reader?: boolean }) {
  const notice = useCopyNotice((state) => state.notice);
  const colors = useColors();
  const insets = useSafeAreaInsets();
  if (!notice || notice.reader !== reader) return null;
  return (
    <View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={{
        position: 'absolute',
        top: insets.top + 12,
        alignSelf: 'center',
        zIndex: 100,
        elevation: 8,
        borderRadius: 22,
        backgroundColor: colors.ink,
        paddingVertical: 9,
        paddingHorizontal: 18,
      }}
    >
      <Text style={{ color: colors.surface, fontSize: 14, fontWeight: '600' }}>
        {notice.message}
      </Text>
    </View>
  );
}

// Observe the hold without claiming the native selection or scrolling gesture.
export function CopyableText({
  fullText,
  reader = false,
  children,
  style,
  selectable,
  numberOfLines,
}: Pick<TextProps, 'style' | 'selectable' | 'numberOfLines'> & {
  children: string;
  fullText: string;
  reader?: boolean;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const start = useRef({ x: 0, y: 0 });
  const cancel = () => {
    clearTimeout(timer.current);
    timer.current = undefined;
  };
  useEffect(() => cancel, [fullText]);
  function begin(x: number, y: number) {
    cancel();
    start.current = { x, y };
    timer.current = setTimeout(() => {
      timer.current = undefined;
      void copy(fullText, reader);
    }, 420);
  }
  function move(x: number, y: number) {
    if (timer.current && Math.hypot(x - start.current.x, y - start.current.y) > 9) cancel();
  }
  const accessibility = {
    accessibilityHint: 'Hold to copy all text',
    accessibilityActions: [{ name: 'copy', label: 'Copy all text' }],
    onAccessibilityAction: () => void copy(fullText, reader),
  };
  return (
    <View
      onPointerDown={
        Platform.OS === 'web'
          ? (e) => {
              const p = e.nativeEvent;
              if (p.button === 0 && p.isPrimary) begin(p.pageX, p.pageY);
              else cancel();
            }
          : undefined
      }
      onPointerMove={
        Platform.OS === 'web' ? (e) => move(e.nativeEvent.pageX, e.nativeEvent.pageY) : undefined
      }
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onTouchStart={
        Platform.OS !== 'web'
          ? (e) => {
              const p = e.nativeEvent;
              if (p.touches.length === 1) begin(p.pageX, p.pageY);
              else cancel();
            }
          : undefined
      }
      onTouchMove={
        Platform.OS !== 'web' ? (e) => move(e.nativeEvent.pageX, e.nativeEvent.pageY) : undefined
      }
      onTouchEnd={cancel}
      onTouchCancel={cancel}
    >
      {/* On iOS a read-only UITextView gives selection handles for a range. */}
      {Platform.OS === 'ios' && selectable ? (
        <TextInput
          {...accessibility}
          readOnly
          multiline
          scrollEnabled={false}
          showSoftInputOnFocus={false}
          numberOfLines={numberOfLines}
          style={[{ padding: 0 }, style]}
          value={children}
        />
      ) : (
        <Text
          {...accessibility}
          selectable={selectable}
          style={style}
          numberOfLines={numberOfLines}
        >
          {children}
        </Text>
      )}
    </View>
  );
}
