import { LocationLine } from './ui/LocationLine';
import { CopyableText, CopyNotice } from './ui/CopyableText';
import { captionDirection } from '../localization/captionDirection';
import { Feather } from '@expo/vector-icons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { FeedPost } from '../types/social';
import { createThemedStyles, useColors } from '../theme/tokens';
import { Avatar } from './Avatar';

export function PostCaption({ post }: { post: FeedPost }) {
  const [open, setOpen] = useState(false);
  const colors = useColors();
  const styles = useStyles();
  if (!post.caption.trim()) return null;
  const direction = captionDirection(post.caption);
  const long = post.caption.length > 140 || /\n.*\n.*\n/.test(post.caption);
  const close = () => setOpen(false);
  const preview = (
    <CopyableText
      selectable
      fullText={post.caption}
      style={[post.image ? styles.caption : styles.textPost, direction]}
      numberOfLines={long && post.image ? 3 : undefined}
    >
      {long
        ? post.caption
            .slice(0, 140)
            .replace(/[\uD800-\uDBFF]$/, '')
            .trimEnd() + '…'
        : post.caption}
    </CopyableText>
  );
  if (!long) return preview;
  return (
    <>
      {preview}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'See more from ' + post.author.name}
        onPress={() => setOpen(true)}
      >
        <Text style={styles.more}>See more</Text>
      </Pressable>
      {open && (
        <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
          <SafeAreaView style={styles.screen}>
            <View style={styles.header}>
              <Avatar uri={post.author.avatar} size={38} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.name}>
                  {post.author.name}
                </Text>
                <LocationLine place={post.place} />
                <Text numberOfLines={1} style={styles.handle}>
                  {post.author.handle}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close description"
                onPress={close}
                style={styles.close}
              >
                <Feather name="x" size={21} color={colors.ink} />
              </Pressable>
            </View>
            <ScrollView
              style={{ flex: 1 }}
              nestedScrollEnabled
              persistentScrollbar
              contentContainerStyle={styles.content}
            >
              <CopyableText
                reader
                selectable
                fullText={post.caption}
                style={[styles.body, direction]}
              >
                {post.caption}
              </CopyableText>
            </ScrollView>
            <CopyNotice reader />
          </SafeAreaView>
        </Modal>
      )}
    </>
  );
}

const useStyles = createThemedStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: colors.surface,
  },
  close: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvasAlt,
  },
  name: { fontSize: 16, fontWeight: '600', color: colors.ink },
  handle: { fontSize: 12, fontWeight: '600', color: colors.ink },
  more: { fontSize: 12, color: colors.brand, fontWeight: '600', paddingVertical: 6 },
  content: { padding: 22, paddingBottom: 40 },
  caption: { color: colors.ink, fontSize: 15, lineHeight: 22, marginTop: 10 },
  textPost: {
    color: colors.ink,
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '700',
    paddingVertical: 8,
  },
  body: { fontSize: 17, lineHeight: 27, color: colors.ink },
}));
