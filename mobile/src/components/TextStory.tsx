import { StyleSheet, Text, View } from 'react-native';
import { captionDirection } from '../localization/captionDirection';

export function storyFontSize(text: string) {
  return text.length > 100 ? 23 : text.length > 45 ? 29 : 36;
}

export function StoryBackground() {
  return (
    <View pointerEvents="none" style={styles.background}>
      <View style={[styles.ring, { top: -110, right: -125 }]} />
      <View style={[styles.ring, { bottom: -160, left: -165, borderColor: '#3A98763D' }]} />
    </View>
  );
}

export function TextStory({ text }: { text: string }) {
  return (
    <View pointerEvents="none" style={styles.background}>
      <StoryBackground />
      <Text
        adjustsFontSizeToFit
        minimumFontScale={0.45}
        style={[
          styles.text,
          captionDirection(text),
          { textAlign: 'center', fontSize: storyFontSize(text) },
        ]}
      >
        {text}
      </Text>
    </View>
  );
}
const styles = StyleSheet.create({
  background: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    backgroundColor: '#105546',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: '12%',
  },
  ring: {
    position: 'absolute',
    width: 330,
    height: 330,
    borderRadius: 165,
    borderWidth: 54,
    borderColor: '#8DE8C416',
  },
  text: { fontWeight: '700', flexShrink: 1, color: 'white' },
});
