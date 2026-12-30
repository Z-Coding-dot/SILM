import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { captionDirection } from '../../localization/captionDirection';
import { useColors } from '../../theme/tokens';

export function SendingPreview({ body }: { body: string }) {
  const colors = useColors();
  if (!body) return null;
  return (
    <View
      accessibilityLabel="Sending reply"
      accessibilityLiveRegion="polite"
      style={{
        marginHorizontal: 12,
        marginVertical: 6,
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 16,
        backgroundColor: colors.brandSoft,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
      }}
    >
      <Text
        numberOfLines={3}
        style={[
          { flex: 1, fontSize: 14, lineHeight: 20, color: colors.ink },
          captionDirection(body),
        ]}
      >
        {body}
      </Text>
      <Feather name="clock" size={14} color={colors.brandDeep} />
    </View>
  );
}
