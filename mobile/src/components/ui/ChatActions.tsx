import { Feather } from '@expo/vector-icons';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../theme/tokens';
type Action = {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  run: () => void;
  danger?: boolean;
};
export function ChatActions({
  title,
  actions,
  close,
}: {
  title: string;
  actions: (Action | false)[];
  close: () => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.38)' }}>
        <Pressable accessibilityLabel="Close actions" onPress={close} style={{ flex: 1 }} />
        <View
          style={{
            alignSelf: 'center',
            width: '100%',
            maxWidth: 540,
            paddingBottom: insets.bottom + 14,
            paddingHorizontal: 22,
            backgroundColor: colors.surface,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
          }}
        >
          <View
            style={{
              marginVertical: 12,
              alignSelf: 'center',
              width: 38,
              height: 4,
              borderRadius: 4,
              backgroundColor: colors.line,
            }}
          />
          <Text
            numberOfLines={2}
            style={{ color: colors.secondary, fontSize: 14, paddingVertical: 10 }}
          >
            {title}
          </Text>
          {actions.map(
            (action) =>
              action && (
                <Pressable
                  key={action.label}
                  accessibilityRole="button"
                  onPress={() => {
                    close();
                    action.run();
                  }}
                  style={({ pressed }) => ({
                    opacity: pressed ? 0.55 : 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 16,
                    minHeight: 50,
                  })}
                >
                  <Feather
                    name={action.icon}
                    size={20}
                    color={action.danger ? colors.fieldError : colors.brandDeep}
                  />
                  <Text
                    style={{
                      fontWeight: '600',
                      fontSize: 16,
                      color: action.danger ? colors.fieldError : colors.ink,
                    }}
                  >
                    {action.label}
                  </Text>
                </Pressable>
              ),
          )}
        </View>
      </View>
    </Modal>
  );
}
