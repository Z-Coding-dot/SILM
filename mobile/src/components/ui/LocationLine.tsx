import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { useColors } from '../../theme/tokens';

export function LocationLine({
  place,
  time,
  overlay = false,
  compact = false,
}: {
  place?: string | null;
  time?: string;
  overlay?: boolean;
  compact?: boolean;
}) {
  const colors = useColors();
  const location = place?.trim();
  if (!location && !time) return null;
  const style = {
    color: overlay ? '#fff' : colors.secondary,
    fontSize: compact ? 9 : 11,
    lineHeight: compact ? 12 : 15,
    ...(overlay
      ? {
          textShadowColor: 'rgba(0,0,0,0.9)',
          textShadowRadius: 4,
          textShadowOffset: { width: 0, height: 1 },
        }
      : {}),
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' }}>
      {!!location && (
        <>
          <Feather name="map-pin" size={compact ? 9 : 11} color={style.color} />
          <Text numberOfLines={1} style={[style, { flexShrink: 1 }]}>
            {location}
          </Text>
        </>
      )}
      {!!time && (
        <Text numberOfLines={1} style={style}>
          {location ? '· ' : ''}
          {time}
        </Text>
      )}
    </View>
  );
}
