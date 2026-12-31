import { useEffect, useState, type PropsWithChildren } from 'react';
import { KeyboardAvoidingView, Platform, View, type ViewProps } from 'react-native';

// Mount at the screen root. Native keyboard coordinates are screen-relative,
// so a wrapper inside a partially open sheet underestimates the overlap.
export function CommentKeyboardView({ children, style, ...props }: PropsWithChildren<ViewProps>) {
  const [bottom, setBottom] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () =>
      setBottom(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    resize();
    viewport.addEventListener('resize', resize);
    viewport.addEventListener('scroll', resize);
    return () => {
      viewport.removeEventListener('resize', resize);
      viewport.removeEventListener('scroll', resize);
    };
  }, []);
  if (Platform.OS === 'web')
    return (
      <View {...props} style={[{ flex: 1, paddingBottom: bottom }, style]}>
        {children}
      </View>
    );
  return (
    <KeyboardAvoidingView {...props} behavior="padding" style={[{ flex: 1 }, style]}>
      {children}
    </KeyboardAvoidingView>
  );
}
