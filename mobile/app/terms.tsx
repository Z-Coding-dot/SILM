import { ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '../src/components/ui/ScreenHeader';
import { createThemedStyles } from '../src/theme/tokens';

export default function TermsScreen() {
  const styles = useStyles();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title="Terms" back />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Karaktar preview terms</Text>
        <Text style={styles.copy}>
          Karaktar sends account registration, sign-in and recovery information to the configured
          server. Other features are still being connected and may store data on this device. Use
          respectful language, share only content you have permission to use, and do not rely on
          this preview for private or secure communication.
        </Text>
        <Text style={styles.copy}>
          These preview terms describe the current experience and do not replace the final service
          terms that Karaktar will publish before a production launch.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 22, gap: 13 },
  title: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  copy: { color: colors.secondary, fontSize: 12, lineHeight: 19 },
}));
