import { useState } from 'react';
import { Text } from 'react-native';
import { ApiError } from '../../services/api/client';
import { useColors } from '../../theme/tokens';

export function FieldMessage({ message }: { message?: string }) {
  const colors = useColors();
  return message ? (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={{ color: colors.fieldError, fontSize: 12, lineHeight: 17 }}
    >
      {message}
    </Text>
  ) : null;
}

type Issues = Record<string, string | undefined>;
export function useFieldErrors() {
  const [errors, set] = useState<Issues>({});
  function validate(next: Issues) {
    set(next);
    return !Object.values(next).some(Boolean);
  }
  function clear(field: string) {
    set((old) => ({ ...old, [field]: undefined, form: undefined }));
  }
  function server(error: unknown, keys: string[], fallback = 'Please try again.') {
    const next: Issues = {};
    if (error instanceof ApiError) {
      for (const key of keys) {
        const message = error.fields[key]?.[0];
        if (typeof message === 'string') next[key] = message;
      }
    }
    if (!Object.keys(next).length) next.form = error instanceof Error ? error.message : fallback;
    set(next);
  }
  return { errors, validate, clear, server };
}
export function profileErrors(name: string, username: string) {
  return {
    name:
      name.trim().length < 2
        ? 'Enter your name (at least 2 characters).'
        : name.trim().length > 40
          ? 'Use at most 40 characters.'
          : undefined,
    username: /^[a-zA-Z0-9._]{3,20}$/.test(username)
      ? undefined
      : 'Username must be 3–20 letters, numbers, dots, or underscores.',
  };
}
export function passwordError(password: string) {
  if (Array.from(password).length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password))
    return 'Use at least 8 characters, including a letter and a number.';
  if (password.length > 72) return 'Use at most 72 characters.';
}
