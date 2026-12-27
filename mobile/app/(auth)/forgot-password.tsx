import { forgotPassword } from '../../src/services/api/auth.api';
import { useState } from 'react';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthField, AuthFrame, useAuthStyles } from '../../src/components/auth/AuthFrame';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { useColors } from '../../src/theme/tokens';

export default function ForgotPasswordScreen() {
  const colors = useColors();
  const authStyles = useAuthStyles();
  const [contact, setContact] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    if (!contact.trim()) {
      setError('Enter the phone number or email on your account.');
      return;
    }
    const value = contact.includes('@') ? contact.trim() : contact.replace(/[()\s-]/g, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && !/^\+[1-9][0-9]{7,14}$/.test(value))
      return setError('Enter your email or verified phone with country code.');
    setBusy(true);
    setError('');
    try {
      const { challenge } = await forgotPassword(value);
      router.push({ pathname: '/(auth)/verify', params: { challenge } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unable to request a code.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <AuthFrame
            title="Find your way back"
            subtitle="Enter your email or verified phone with country code. We send the code by email."
          >
            <Text
              style={{
                color: colors.brand,
                fontSize: 9,
                letterSpacing: 1.1,
                fontWeight: '700',
                marginTop: 26,
                marginBottom: 13,
              }}
            >
              ACCOUNT CONTACT
            </Text>
            <AuthField
              label="Phone or email"
              value={contact}
              onChangeText={setContact}
              placeholder="Your phone number or email"
              keyboardType="email-address"
            />
            {error ? <Text style={authStyles.error}>{error}</Text> : null}
            <PrimaryButton
              title={busy ? 'Sending...' : 'Continue'}
              disabled={busy}
              onPress={submit}
              style={{ marginTop: 21 }}
            />
            <Text
              style={{
                color: colors.muted,
                fontSize: 10,
                lineHeight: 16,
                textAlign: 'center',
                marginTop: 17,
              }}
            >
              If the details match, check the email linked to your account.
            </Text>
          </AuthFrame>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
