import { FieldMessage, useFieldErrors } from '../../src/components/auth/fields';
import { useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthField, AuthFrame, useAuthStyles } from '../../src/components/auth/AuthFrame';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { login } from '../../src/services/api/auth.api';
import { activateAccount } from '../../src/services/api/session';
import { useColors, createThemedStyles } from '../../src/theme/tokens';

export default function SignInScreen() {
  const colors = useColors();
  const styles = useStyles();
  const authStyles = useAuthStyles();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { errors, validate, server, clear } = useFieldErrors();
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (busy) return;
    const emailIssue = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim())
      ? undefined
      : 'Enter a valid email address.';
    if (
      !validate({
        email: emailIssue,
        password:
          Array.from(password).length < 8
            ? 'Enter a password of at least 8 characters.'
            : undefined,
      })
    )
      return;
    setBusy(true);
    try {
      const result = await login(identifier.trim(), password);
      if ('challenge' in result) {
        router.push({ pathname: '/(auth)/verify', params: { challenge: result.challenge } });
      } else {
        activateAccount(result);
        router.replace('/(tabs)');
      }
    } catch (e) {
      server(e, ['email', 'password']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <AuthFrame
            title="Welcome back"
            subtitle="Enter your email and password to continue."
            onBack={() => {
              if (router.canGoBack()) router.back();
              else router.replace('/(auth)');
            }}
          >
            <View style={authStyles.form}>
              <AuthField
                label="Email address"
                value={identifier}
                error={errors.email}
                onChangeText={(value) => {
                  clear('email');
                  setIdentifier(value);
                }}
                placeholder="you@example.com"
                keyboardType="email-address"
              />
              <AuthField
                label="Password"
                value={password}
                error={errors.password}
                onChangeText={(value) => {
                  clear('password');
                  if (errors.email === 'Invalid email or password.') clear('email');
                  setPassword(value);
                }}
                placeholder="At least 8 characters"
                secureTextEntry={!showPassword}
                right={
                  <Pressable
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                    onPress={() => setShowPassword((value) => !value)}
                  >
                    <Feather
                      name={showPassword ? 'eye-off' : 'eye'}
                      size={17}
                      color={colors.secondary}
                    />
                  </Pressable>
                }
              />

              <Pressable
                onPress={() => router.push('/(auth)/forgot-password')}
                style={{ alignSelf: 'flex-end' }}
              >
                <Text style={authStyles.link}>Forgot password?</Text>
              </Pressable>
              <FieldMessage message={errors.form} />
              <PrimaryButton
                busy={busy}
                disabled={busy}
                title={'Sign in'}
                onPress={submit}
                style={{ marginTop: 5 }}
              />
              <View style={authStyles.divider} />
              <Text style={authStyles.foot}>
                New to Karaktar?{' '}
                <Text onPress={() => router.push('/(auth)/sign-up')} style={authStyles.link}>
                  Create an account
                </Text>
              </Text>
            </View>
            <View style={styles.footer}>
              <Feather name="shield" size={14} color={colors.brand} />
              <Text style={styles.footerText}>Your community, at your pace.</Text>
            </View>
          </AuthFrame>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  footer: {
    marginTop: 'auto',
    paddingTop: 36,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 7,
  },
  footerText: { color: colors.muted, fontSize: 10 },
}));
