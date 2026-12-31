import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';
export function ViewBadge({ views = 0 }: { views?: number }) {
  return (
    <View
      pointerEvents="none"
      accessible
      accessibilityLabel={views + ' views'}
      style={{
        position: 'absolute',
        left: 6,
        bottom: 6,
        borderRadius: 12,
        paddingHorizontal: 7,
        paddingVertical: 4,
        backgroundColor: 'rgba(0,0,0,0.58)',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        boxShadow: '0 1px 4px rgba(0,0,0,0.24)',
      }}
    >
      <Feather name="eye" color="#fff" size={12} />
      <Text
        style={{
          color: '#fff',
          fontSize: 11,
          fontWeight: '700',
          textShadowColor: '#000',
          textShadowRadius: 3,
        }}
      >
        {views.toLocaleString()}
      </Text>
    </View>
  );
}
