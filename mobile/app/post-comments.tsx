import { CommentKeyboardView } from '../src/components/ui/CommentKeyboardView';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { PostContent } from './post/[id]';

export default function PostComments() {
  return (
    <CommentKeyboardView style={{ backgroundColor: 'rgba(0,0,0,0.4)' }}>
      <Pressable
        accessibilityLabel="Dismiss comments"
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        style={{ height: '9%' }}
      />
      <View
        style={{ flex: 1, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' }}
      >
        <PostContent modal />
      </View>
    </CommentKeyboardView>
  );
}
