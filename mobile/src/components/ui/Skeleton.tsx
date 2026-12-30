import { useEffect, useState, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tabBarBottom, tabBarHeight } from '../navigation/metrics';
import { radius, useColors } from '../../theme/tokens';

// Animate a whole section together, rather than starting a timer for each shape.
function Pulse({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(0.85));
  useEffect(() => {
    if (reduced) return;
    const fade = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: 800,
        easing: Easing.inOut(Easing.sin),
        isInteraction: false,
        useNativeDriver: Platform.OS !== 'web',
      });
    const loop = Animated.loop(Animated.sequence([fade(0.44), fade(0.85)]));
    loop.start();
    return () => loop.stop();
  }, [opacity, reduced]);
  return (
    <Animated.View
      pointerEvents="none"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
      style={[style, { opacity: reduced ? 0.8 : opacity }]}
    >
      {children}
    </Animated.View>
  );
}

function Block({ style }: { style: ViewStyle }) {
  const colors = useColors();
  return <View style={[{ backgroundColor: colors.line, borderRadius: 8 }, style]} />;
}

const circle = (size: number) => ({ width: size, height: size, borderRadius: size / 2 });

export function StoriesSkeleton() {
  return (
    <Pulse style={{ flexDirection: 'row', gap: 15 }}>
      {[42, 54, 39, 48].map((width) => (
        <View key={width} style={{ alignItems: 'center', width: 70, gap: 9 }}>
          <Block style={circle(62)} />
          <Block style={{ width, height: 9 }} />
        </View>
      ))}
    </Pulse>
  );
}

export function ReelRailSkeleton() {
  return (
    <Pulse style={{ flexDirection: 'row', gap: 9 }}>
      {[0, 1, 2].map((i) => (
        <Block key={i} style={{ width: 126, height: 174, borderRadius: 16 }} />
      ))}
    </Pulse>
  );
}

function Byline({ index = 0, square = false }: { index?: number; square?: boolean }) {
  return (
    <View style={styles.row}>
      <Block style={square ? { width: 64, height: 64, borderRadius: 12 } : circle(42)} />
      <View style={{ flex: 1, gap: 8 }}>
        <Block style={{ width: index % 2 ? '48%' : '36%', height: 11 }} />
        <Block style={{ width: index % 3 ? '66%' : '82%', height: 9 }} />
      </View>
      <Block style={{ width: 26, height: 9 }} />
    </View>
  );
}

export function RowsSkeleton({ count = 5, square = false }: { count?: number; square?: boolean }) {
  return (
    <Pulse style={{ width: '100%', gap: 22, paddingVertical: 12 }}>
      {Array.from({ length: count }, (_, i) => (
        <Byline key={i} index={i} square={square} />
      ))}
    </Pulse>
  );
}

export function PostSkeleton() {
  const colors = useColors();
  return (
    <View
      style={{
        backgroundColor: colors.surface,
        borderRadius: radius.lg,
        marginHorizontal: 12,
        marginTop: 10,
        padding: 13,
      }}
    >
      <Pulse style={{ gap: 12 }}>
        <Byline />
        <Block style={{ width: '94%', height: 10 }} />
        <Block style={{ width: '60%', height: 10 }} />
        <Block style={{ width: '100%', aspectRatio: 1.25, borderRadius: 14 }} />
        <View style={styles.row}>
          {[0, 1, 2].map((i) => (
            <Block key={i} style={circle(20)} />
          ))}
          <Block style={{ marginLeft: 'auto', width: 16, height: 20, borderRadius: 4 }} />
        </View>
      </Pulse>
    </View>
  );
}

export function GridSkeleton({ explore = false }: { explore?: boolean }) {
  return (
    <Pulse
      style={{
        width: '100%',
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        rowGap: explore ? 8 : 4,
      }}
    >
      {Array.from({ length: 6 }, (_, i) => (
        <Block
          key={i}
          style={{
            width: explore ? '31.5%' : '32.4%',
            aspectRatio: explore ? 0.68 : 0.85,
            borderRadius: explore ? 12 : 9,
          }}
        />
      ))}
    </Pulse>
  );
}

export function ChatSkeleton() {
  return (
    <Pulse style={{ gap: 14, padding: 16 }}>
      {['58%', '43%', '67%', '52%', '32%'].map((width, i) => (
        <Block
          key={width}
          style={{
            width: width as `${number}%`,
            height: i === 2 ? 60 : 38,
            borderRadius: 18,
            alignSelf: i % 2 ? 'flex-end' : 'flex-start',
          }}
        />
      ))}
    </Pulse>
  );
}

export function ReelSkeleton({ inTab }: { inTab: boolean }) {
  const insets = useSafeAreaInsets();
  const bottom = inTab ? tabBarHeight + tabBarBottom(insets.bottom) : insets.bottom;
  return (
    <Pulse
      style={{
        ...StyleSheet.absoluteFill,
        backgroundColor: '#1A2420',
        paddingHorizontal: 18,
        paddingBottom: bottom + 30,
        justifyContent: 'flex-end',
      }}
    >
      <View style={{ position: 'absolute', right: 16, bottom: bottom + 48, gap: 24 }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <View key={i} style={[styles.overlay, circle(30)]} />
        ))}
      </View>
      <View style={{ width: '75%', gap: 12 }}>
        <View style={styles.row}>
          <View style={[styles.overlay, circle(38)]} />
          <View style={[styles.overlay, { width: '45%', height: 12 }]} />
        </View>
        <View style={[styles.overlay, { height: 10 }]} />
        <View style={[styles.overlay, { width: '64%', height: 10 }]} />
      </View>
    </Pulse>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  overlay: { backgroundColor: '#43524B', borderRadius: 8 },
});
