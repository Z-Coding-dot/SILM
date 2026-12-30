import { type ComponentRef, forwardRef, useImperativeHandle, useLayoutEffect, useRef } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  View,
  TextInput,
  useWindowDimensions,
  type TextInputProps,
} from 'react-native';
import { captionDirection } from '../../localization/captionDirection';

type Props = Omit<TextInputProps, 'multiline' | 'onSubmitEditing' | 'submitBehavior'> & {
  minHeight?: number;
  maxHeight?: number;
  centered?: boolean;
};

export const GrowingTextInput = forwardRef<ComponentRef<typeof TextInput>, Props>(
  function GrowingTextInput(
    { minHeight = 40, maxHeight = 120, centered = false, style, value, ...props },
    ref,
  ) {
    const input = useRef<ComponentRef<typeof TextInput>>(null);
    useImperativeHandle(ref, () => input.current!, []);
    const { width, fontScale } = useWindowDimensions();
    const web = Platform.OS === 'web';

    // A textarea's scrollHeight cannot shrink until its previous height is released.
    useLayoutEffect(() => {
      if (!web || !input.current) return;
      const field = input.current as unknown as HTMLTextAreaElement;
      const top = field.scrollTop;
      field.style.height = 'auto';
      const height = field.scrollHeight + field.offsetHeight - field.clientHeight;
      field.style.height = Math.max(minHeight, Math.min(maxHeight, height)) + 'px';
      field.style.overflowY = height > maxHeight ? 'auto' : 'hidden';
      if (height > maxHeight)
        field.scrollTop = field.selectionEnd === field.value.length ? field.scrollHeight : top;
    }, [web, value, minHeight, maxHeight, width, fontScale]);

    const direction = centered
      ? { ...captionDirection(value), textAlign: 'center' as const }
      : captionDirection(value);
    const common = {
      ...props,
      value,
      multiline: true,
      submitBehavior: 'newline' as const,
      scrollEnabled: true,
    };
    const spacing = { paddingHorizontal: 16, textAlignVertical: 'top' as const };
    if (web)
      return (
        <TextInput
          {...common}
          ref={input}
          rows={1}
          style={[style, direction, spacing, { minHeight, maxHeight }]}
        />
      );

    // Let native text layout measure wrapped lines independently of the scrollable editor.
    // An extra zero-width character measures the blank line after a final Return.
    const { flex, marginTop, ...appearance } = StyleSheet.flatten(style) ?? {};
    return (
      <View style={{ flex, marginTop, minHeight, maxHeight, overflow: 'hidden' }}>
        <Text
          accessible={false}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[appearance, direction, spacing, { opacity: 0, flexShrink: 0 }]}
        >
          {(value ?? '') + '\u200b'}
        </Text>
        <TextInput
          {...common}
          ref={input}
          style={[appearance, direction, spacing, StyleSheet.absoluteFill]}
        />
      </View>
    );
  },
);
