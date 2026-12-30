import {
  FieldMessage,
  useFieldErrors,
  profileErrors,
  passwordError,
} from '../../src/components/auth/fields';
import { useEffect, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthField, AuthFrame, useAuthStyles } from '../../src/components/auth/AuthFrame';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { available, register } from '../../src/services/api/auth.api';
import { useColors } from '../../src/theme/tokens';

export default function SignUpScreen() {
  const colors = useColors();
  const authStyles = useAuthStyles();
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const { errors, validate, server, clear } = useFieldErrors();
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState('');
  const usernameTaken = !!username && taken === username;
  useEffect(() => {
    if (!/^[a-zA-Z0-9._]{3,20}$/.test(username)) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      available(username, controller.signal)
        .then((ok) => {
          if (!controller.signal.aborted) setTaken(ok ? '' : username);
        })
        .catch(() => {
          if (!controller.signal.aborted) setTaken('');
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username]);
  const submit = async () => {
    if (busy) return;
    const emailIssue = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? undefined
      : 'Enter a valid email address.';
    const issues = profileErrors(name, username);
    if (usernameTaken) issues.username = 'This username is already in use.';
    if (
      !validate({
        ...issues,
        email: emailIssue,
        password: passwordError(password),
        accepted: accepted ? undefined : 'Please accept the Terms and Privacy Policy to continue.',
      })
    )
      return;
    setBusy(true);
    try {
      const { challenge } = await register({
        name: name.trim(),
        email: email.trim(),
        username,
        password,
        accepted,
      });
      router.push({ pathname: '/(auth)/verify', params: { challenge } });
    } catch (e) {
      server(e, ['name', 'email', 'username', 'password', 'accepted']);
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
            title="Join your community"
            subtitle="Choose a username and enter your details."
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/(auth)'))}
          >
            <View style={authStyles.form}>
              <AuthField
                label="Your name"
                value={name}
                error={errors.name}
                onChangeText={(value) => {
                  clear('name');
                  setName(value);
                }}
                placeholder="How should we call you?"
              />
              <AuthField
                label="Username"
                hint="Use 3 to 20 letters, numbers, dots or underscores."
                value={username}
                error={usernameTaken ? 'This username is already in use.' : errors.username}
                onChangeText={(value) => {
                  clear('username');
                  setUsername(value.replace(/^@/, ''));
                }}
                placeholder="your.name"
              />

              <AuthField
                label="Email address"
                value={email}
                error={errors.email}
                onChangeText={(value) => {
                  clear('email');
                  setEmail(value);
                }}
                placeholder="you@example.com"
                keyboardType="email-address"
              />
              <AuthField
                label="Password"
                hint="Use at least 8 characters, including a letter and a number."
                value={password}
                error={errors.password}
                onChangeText={(value) => {
                  clear('password');
                  setPassword(value);
                }}
                placeholder="Create a password"
                secureTextEntry={!showPassword}
                right={
                  <Pressable
                    accessibilityRole="button"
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
                accessibilityRole="checkbox"
                accessibilityState={{ checked: accepted }}
                onPress={() => {
                  clear('accepted');
                  setAccepted(!accepted);
                }}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 5 }}
              >
                <Feather
                  name={accepted ? 'check-square' : 'square'}
                  size={17}
                  color={accepted ? colors.brand : colors.secondary}
                />
                <Text style={{ color: colors.secondary, fontSize: 10, flex: 1, lineHeight: 16 }}>
                  I agree to the{' '}
                  <Text
                    onPress={(event) => {
                      event.stopPropagation();
                      router.push('/terms');
                    }}
                    style={authStyles.link}
                  >
                    Terms
                  </Text>{' '}
                  and{' '}
                  <Text
                    onPress={(event) => {
                      event.stopPropagation();
                      router.push('/privacy');
                    }}
                    style={authStyles.link}
                  >
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </Pressable>
              <FieldMessage message={errors.accepted} />
              <FieldMessage message={errors.form} />
              <PrimaryButton
                busy={busy}
                title={'Create account'}
                disabled={busy}
                onPress={submit}
                style={{ marginTop: 12 }}
              />
              <Text style={[authStyles.foot]}>
                Already have an account?{' '}
                <Text onPress={() => router.replace('/(auth)/sign-in')} style={authStyles.link}>
                  Sign in
                </Text>
              </Text>
            </View>
          </AuthFrame>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
