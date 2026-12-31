import { tokenStore } from '../../src/services/api/token';
import { activateAccount } from '../../src/services/api/session';
import { FieldMessage, useFieldErrors, passwordError } from '../../src/components/auth/fields';
import { useState, useRef } from 'react';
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
  const [digits, setDigits] = useState<string[]>(() => Array(6).fill(''));
  const lock = useRef(false);
  const boxes = useRef<(React.ComponentRef<typeof TextInput> | null)[]>([]);
  const [active, focus] = useState(-1);
  function change(index: number, value: string) {
    const incoming = value.replace(/[^0-9]/g, '').slice(0, 6);
    if (value && !incoming) return;
    const start = incoming.length === 6 ? 0 : index;
    const next = digits.slice();
    if (!incoming) next[index] = '';
    else for (let i = 0; i < incoming.length && start + i < 6; i++) next[start + i] = incoming[i];
    clear('code');
    setDigits(next);
    if (next.every(Boolean)) {
      void submit(false, next.join(''));
      return;
    }
    if (incoming) boxes.current[Math.min(start + incoming.length, 5)]?.focus();
  }

  const { errors, validate, server, clear } = useFieldErrors();
  const params = useLocalSearchParams<{ challenge?: string }>();
  const [challenge, setChallenge] = useState(params.challenge);
  const [busy, setBusy] = useState(false);
  const [grant, setGrant] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [note, setNote] = useState('Check your email. The code expires in 10 minutes.');
  const submit = async (resend = false, code = digits.join('')) => {
    if (lock.current) return;
    if (!challenge) return validate({ form: 'Request a new code from sign-in or recovery.' });
    if (
      !validate(
        grant
          ? {
              password: passwordError(password),
              confirmation: password !== confirmation ? 'Passwords do not match.' : undefined,
            }
          : {
              code:
                !resend && code.length !== 6 ? 'Enter the 6-digit code to continue.' : undefined,
            },
      )
    )
      return;
    lock.current = true;
    setBusy(true);
    try {
      if (grant) {
        await resetPassword(grant, password, confirmation);
        router.replace('/(auth)/sign-in');
      } else if (resend) {
        const result = await resendCode(challenge);
        setChallenge(result.challenge);
        setDigits(Array(6).fill(''));
        setNote('Check your inbox for the new code.');
      } else {
        const result = await verifyCode(challenge, code);
        if ('grant' in result) {
          setGrant(result.grant);
          setDigits(Array(6).fill(''));
        } else {
          if (!result.token || !result.user?.id)
            throw new Error('Session unavailable. Please sign in.');
          await tokenStore.write(result.token);
          activateAccount(result.user);
          router.replace('/(tabs)');
        }
      }
    } catch (e) {
      if (!grant && !resend) {
        setDigits(Array(6).fill(''));
        requestAnimationFrame(() => boxes.current[0]?.focus());
      }
      server(e, grant ? ['password', 'password_confirmation'] : ['code']);
    } finally {
      lock.current = false;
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
                  error={errors.password}
                  onChangeText={(value) => {
                    clear('password');
                    clear('confirmation');
                    clear('password_confirmation');
                    setPassword(value);
                  }}
                  placeholder="New password"
                  secureTextEntry
                />
                <AuthField
                  label="Confirm password"
                  value={confirmation}
                  error={errors.confirmation || errors.password_confirmation}
                  onChangeText={(value) => {
                    clear('confirmation');
                    clear('password_confirmation');
                    setConfirmation(value);
                  }}
                  placeholder="Confirm password"
                  secureTextEntry
                />
              </View>
            ) : (
              <View style={styles.codeWrap}>
                <View style={styles.row}>
                  {digits.map((digit, index) => (
                    <TextInput
                      key={index}
                      ref={(node) => {
                        boxes.current[index] = node;
                      }}
                      value={digit}
                      editable={!busy}
                      selectTextOnFocus
                      onFocus={() => focus(index)}
                      onBlur={() => focus(-1)}
                      onKeyPress={({ nativeEvent }) => {
                        if (nativeEvent.key === 'Backspace' && !digit && index > 0) {
                          change(index - 1, '');
                          boxes.current[index - 1]?.focus();
                        }
                      }}
                      onChangeText={(value) => change(index, value)}
                      keyboardType="number-pad"
                      textContentType={index === 0 ? 'oneTimeCode' : 'none'}
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      underlineColorAndroid="transparent"
                      selectionColor={colors.brand}
                      maxLength={12}
                      style={[
                        styles.code,
                        active === index && styles.active,
                        !!(errors.code || errors.form) && styles.invalid,
                      ]}
                      accessibilityLabel={'Verification code digit ' + (index + 1) + ' of 6'}
                    />
                  ))}
                </View>
                <FieldMessage message={errors.code} />
              </View>
            )}

            <FieldMessage message={errors.form} />
            <PrimaryButton
              busy={busy}
              disabled={busy}
              title={grant ? 'Reset password' : 'Verify code'}
              onPress={() => submit()}
              style={{ marginTop: 18 }}
            />
            {!grant && (
              <>
                <Text style={styles.note}>
                  {__DEV__ && process.env.EXPO_PUBLIC_LOCAL_MAIL === 'log'
                    ? 'Local development: check the Karaktar verification code in the computer’s Laravel log. Codes expire in 10 minutes.'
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
  codeWrap: { marginTop: 28, gap: 8 },
  row: {
    flexDirection: 'row',
    ...(Platform.OS === 'web' ? {} : { direction: 'ltr' as const }),
    gap: 7,
    width: '100%',
    maxWidth: 360,
    alignSelf: 'center',
  },
  active: { borderWidth: 2, borderColor: colors.brand, backgroundColor: colors.brandSoft },
  invalid: { borderColor: colors.fieldError },
  code: {
    flex: 1,
    minWidth: 0,
    height: 54,
    padding: 0,
    outlineWidth: 0,
    fontWeight: '600',
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    textAlign: 'center',
    fontSize: 24,

    color: colors.ink,
  },
  note: { color: colors.muted, textAlign: 'center', fontSize: 10, lineHeight: 16, marginTop: 14 },
  resend: { color: colors.secondary, textAlign: 'center', fontSize: 10, marginTop: 20 },
}));
