import { usePublication } from '../../store/publication';
import { GlassView, isLiquidGlassAvailable, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { useTheme } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';
import * as Haptics from 'expo-haptics';
import { BlurView } from 'expo-blur';
import {
  ActivityIndicator,
  Text,
  I18nManager,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  Easing,
  useReducedMotion,
  withDelay,
  useSharedValue,
  withTiming,
  cancelAnimation,
} from 'react-native-reanimated';
import { tabBarBottom, tabBarHeight } from './metrics';
import { createThemedStyles } from '../../theme/tokens';
import { showTabBar, tabBarOffset } from './scrollVisibility';

type Route = { key: string; name: string };
type Props = { state: { index: number; routes: Route[] }; navigateToTab: (key: string) => void };
const tabMeta: Record<string, { label: string; icon: keyof typeof Feather.glyphMap }> = {
  index: { label: 'Home', icon: 'home' },
  reels: { label: 'Reels', icon: 'play' },
  create: { label: 'Create', icon: 'plus' },
  notifications: { label: 'Activity', icon: 'heart' },
  profile: { label: 'Profile', icon: 'user' },
};

function ReelsIcon({ color }: { color: string }) {
  return (
    <View
      style={{
        width: 21,
        height: 21,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: color,
        overflow: 'hidden',
        alignItems: 'center',
      }}
    >
      <View
        style={{
          width: '100%',
          height: 5,
          borderBottomWidth: 1.7,
          borderColor: color,
          flexDirection: 'row',
          justifyContent: 'space-evenly',
        }}
      >
        {[0, 1].map((key) => (
          <View
            key={key}
            style={{
              width: 1.7,
              height: 5,
              backgroundColor: color,
              transform: [{ rotate: '-32deg' }],
            }}
          />
        ))}
      </View>
      <View
        style={{
          marginTop: 2.5,
          marginLeft: 1.5,
          borderLeftWidth: 6,
          borderLeftColor: color,
          borderTopWidth: 3.5,
          borderBottomWidth: 3.5,
          borderTopColor: 'transparent',
          borderBottomColor: 'transparent',
        }}
      />
    </View>
  );
}
function CreateIcon() {
  const upload = usePublication((s) => s.reelUpload);
  const reduced = useReducedMotion();
  const percent = upload?.percent ?? 0;
  const fill = useAnimatedStyle(() => ({
    width: withTiming(percent + '%', { duration: reduced ? 0 : 180 }) as `${number}%`,
  }));
  if (!upload) return <Feather name="plus" size={22} color="#fff" />;
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={upload.label}
      accessibilityValue={
        upload.percent === null ? { text: upload.label } : { min: 0, max: 100, now: percent }
      }
      style={{ alignItems: 'center', gap: 3 }}
    >
      {upload.percent === null || percent === 100 ? (
        <ActivityIndicator color="#fff" size="small" />
      ) : (
        <>
          <Text
            maxFontSizeMultiplier={1.15}
            style={{
              color: '#fff',
              fontSize: 11,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
            }}
          >
            {percent}%
          </Text>
          <View
            style={{
              width: 26,
              height: 3,
              borderRadius: 2,
              overflow: 'hidden',
              backgroundColor: 'rgba(255,255,255,0.3)',
            }}
          >
            <Animated.View
              style={[{ height: 3, borderRadius: 2, backgroundColor: '#fff' }, fill]}
            />
          </View>
        </>
      )}
    </View>
  );
}

function TabItem({
  route,
  index,
  currentIndex,
  navigateToTab,
  dark,
}: {
  route: Route;
  index: number;
  currentIndex: number;
  navigateToTab: (key: string) => void;
  dark: boolean;
}) {
  const styles = useStyles();
  const active = index === currentIndex;
  const iconColor = active ? (dark ? '#B5E5CA' : '#075B3C') : dark ? '#A3B0A7' : '#607168';
  const meta = tabMeta[route.name];
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={meta.label}
      onPress={() => {
        showTabBar();
        Haptics.selectionAsync();
        navigateToTab(route.key);
      }}
      style={styles.item}
    >
      <View style={[styles.iconPill, route.name === 'create' && styles.createPill]}>
        {route.name === 'create' ? (
          <CreateIcon />
        ) : route.name === 'reels' ? (
          <ReelsIcon color={iconColor} />
        ) : (
          <Feather name={meta.icon} size={21} color={iconColor} />
        )}
      </View>
    </Pressable>
  );
}

export function LiquidTabBar({ state, navigateToTab }: Props) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { dark } = useTheme();
  const nativeGlass =
    Platform.OS === 'ios' && isGlassEffectAPIAvailable() && isLiquidGlassAvailable();
  const bottom = tabBarBottom(insets.bottom);
  const tabs = state.routes.filter((route) => route.name !== 'explore');
  const selected = tabs.findIndex((route) => route.key === state.routes[state.index]?.key);
  const previous = useRef(selected);
  const reduced = useReducedMotion();
  const slotWidth = useSharedValue(0);
  const startEdge = useSharedValue(Math.max(0, selected));
  const endEdge = useSharedValue(Math.max(0, selected));
  const direction = I18nManager.isRTL ? -1 : 1;
  useEffect(() => {
    const from = previous.current;
    previous.current = selected;
    if (selected < 0) return;
    if (reduced || from < 0 || from === selected) {
      startEdge.set(selected);
      endEdge.set(selected);
      return;
    }
    // Move the leading edge first. The other edge follows and restores the capsule.
    const leading = selected > from ? endEdge : startEdge;
    const trailing = selected > from ? startEdge : endEdge;
    const timing = { duration: 260, easing: Easing.inOut(Easing.quad) };
    cancelAnimation(trailing);
    leading.set(withTiming(selected, timing));
    trailing.set(withDelay(95, withTiming(selected, timing)));
  }, [selected, startEdge, endEdge, reduced]);
  const slide = useAnimatedStyle(() => ({
    transform: [
      { translateX: direction * (startEdge.get() + endEdge.get()) * 0.5 * slotWidth.get() },
    ],
  }));
  const stretch = useAnimatedStyle(() => {
    const slot = slotWidth.get();
    const base = Math.min(58, slot * 0.94);
    const extension = Math.min(base * 0.95, Math.abs(endEdge.get() - startEdge.get()) * slot);
    return { width: base + extension };
  });
  useEffect(() => {
    showTabBar();
  }, [state.index]);
  const dockMotion = useAnimatedStyle(() => ({
    transform: [{ translateY: tabBarOffset.value * (bottom + tabBarHeight + 6) }],
    opacity: 1 - tabBarOffset.value,
  }));
  return (
    <Animated.View pointerEvents="box-none" style={[styles.dock, dockMotion, { bottom }]}>
      <View style={styles.glass}>
        {nativeGlass ? (
          <GlassView
            pointerEvents="none"
            glassEffectStyle="regular"
            colorScheme={dark ? 'dark' : 'light'}
            style={[StyleSheet.absoluteFill, { borderRadius: tabBarHeight / 2 }]}
          />
        ) : (
          <>
            <BlurView
              intensity={72}
              tint={dark ? 'dark' : 'light'}
              style={StyleSheet.absoluteFill}
            />
            <View
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor:
                    Platform.OS === 'android'
                      ? dark
                        ? 'rgba(21,32,27,0.80)'
                        : 'rgba(249,254,250,0.81)'
                      : dark
                        ? 'rgba(14,30,22,0.32)'
                        : 'rgba(248,255,250,0.36)',
                },
              ]}
            />
          </>
        )}
        <View
          pointerEvents="none"
          style={[
            styles.rim,
            { borderTopColor: dark ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.92)' },
          ]}
        />
        <View style={styles.tabRow}>
          {selected >= 0 && (
            <Animated.View
              pointerEvents="none"
              onLayout={(event) => slotWidth.set(event.nativeEvent.layout.width)}
              style={[styles.slot, { width: `${100 / tabs.length}%` }, slide]}
            >
              <Animated.View
                testID="active-tab-background"
                style={[
                  styles.highlight,
                  { backgroundColor: dark ? 'rgba(36,54,43,0.94)' : 'rgba(220,239,227,0.90)' },
                  stretch,
                ]}
              />
            </Animated.View>
          )}
          {tabs.map((route, index) => (
            <TabItem
              key={route.key}
              route={route}
              index={index}
              currentIndex={selected}
              navigateToTab={navigateToTab}
              dark={dark}
            />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

const useStyles = createThemedStyles((colors) => ({
  dock: {
    position: 'absolute',
    left: 12,
    right: 12,
    height: tabBarHeight,
    borderRadius: tabBarHeight / 2,
    shadowColor: '#10271C',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.11,
    shadowRadius: 18,
    elevation: 12,
  },
  glass: {
    flex: 1,
    borderRadius: tabBarHeight / 2,
    overflow: 'hidden',
  },
  rim: {
    ...StyleSheet.absoluteFill,
    borderRadius: tabBarHeight / 2,
    borderWidth: 1,
    borderColor: colors.glassEdge,
  },
  tabRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginHorizontal: 4,
  },
  slot: {
    position: 'absolute',
    start: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
  highlight: { height: 44, borderRadius: 22, flexShrink: 0 },
  iconPill: {
    width: 58,
    maxWidth: '94%',
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createPill: {
    width: 37,
    height: 37,
    borderRadius: 14,
    backgroundColor: colors.brand,
    shadowColor: colors.brand,
    shadowOpacity: 0.24,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
}));
