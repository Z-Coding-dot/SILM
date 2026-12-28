import { useState } from 'react';
import { verifyCode, resendCode, resetPassword } from '../../src/services/api/auth.api';
import { router, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthField, AuthFrame, useAuthStyles } from '../../src/components/auth/AuthFrame';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

export default function VerifyScreen() {
  const colors = useColors();
  const styles = useStyles();
  const authStyles = useAuthStyles();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const params = useLocalSearchParams<{ challenge?: string }>();
  const [challenge, setChallenge] = useState(params.challenge);
  const [busy, setBusy] = useState(false);
  const [grant, setGrant] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [note, setNote] = useState('Check your email. The code expires in 10 minutes.');
  const submit = async (resend = false) => {
    if (busy) return;
    if (!challenge) return setError('Request a new code from sign-in or recovery.');
    if (!grant && !resend && code.length !== 6)
      return setError('Enter the 6-digit code to continue.');
    if (grant && password !== confirmation) return setError('Passwords do not match.');
    setBusy(true);
    setError('');
    try {
      if (grant) {
        await resetPassword(grant, password, confirmation);
        router.replace('/(auth)/sign-in');
      } else if (resend) {
        const result = await resendCode(challenge);
        setChallenge(result.challenge);
        setCode('');
        setNote('Check your inbox for the new code.');
      } else {
        const result = await verifyCode(challenge, code);
        if ('grant' in result) {
          setGrant(result.grant);
          setCode('');
        } else router.replace('/(auth)/sign-in');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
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
            title={grant ? 'Choose a new password' : 'Check it’s you'}
            subtitle={
              grant
                ? 'Use at least 8 characters with a letter and a number.'
                : 'Enter the 6-digit verification code to continue.'
            }
          >
            {grant ? (
              <View style={authStyles.form}>
                <AuthField
                  label="New password"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="New password"
                  secureTextEntry
                />
                <AuthField
                  label="Confirm password"
                  value={confirmation}
                  onChangeText={setConfirmation}
                  placeholder="Confirm password"
                  secureTextEntry
                />
              </View>
            ) : (
              <View style={styles.codeWrap}>
                <TextInput
                  value={code}
                  onChangeText={(value) => setCode(value.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  textContentType="oneTimeCode"
                  maxLength={6}
                  placeholder="······"
                  placeholderTextColor="#AEB8B0"
                  style={styles.code}
                  accessibilityLabel="Verification code"
                />
              </View>
            )}
            {error ? <Text style={authStyles.error}>{error}</Text> : null}
            <PrimaryButton
              disabled={busy}
              title={busy ? 'Please wait...' : grant ? 'Reset password' : 'Verify code'}
              onPress={() => submit()}
              style={{ marginTop: 18 }}
            />
            {!grant && (
              <>
                <Text style={styles.note}>
                  {__DEV__ && process.env.EXPO_PUBLIC_LOCAL_MAIL === 'log'
                    ? 'Local development: check the SILM verification code in the computer’s Laravel log. Codes expire in 10 minutes.'
                    : note}
                </Text>
                <Text style={styles.resend}>
                  Didn’t receive it?{' '}
                  <Text style={authStyles.link} onPress={() => submit(true)}>
                    Try again
                  </Text>
                </Text>
              </>
            )}
          </AuthFrame>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  codeWrap: { marginTop: 30 },
  code: {
    height: 63,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    textAlign: 'center',
    fontSize: 24,
    letterSpacing: 9,
    color: colors.ink,
  },
  note: { color: colors.muted, textAlign: 'center', fontSize: 10, lineHeight: 16, marginTop: 14 },
  resend: { color: colors.secondary, textAlign: 'center', fontSize: 10, marginTop: 20 },
}));
