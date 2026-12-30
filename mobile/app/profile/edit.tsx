import { GrowingTextInput } from '../../src/components/ui/GrowingTextInput';
import { Loader } from '../../src/components/ui/Loader';
import { FieldMessage, useFieldErrors, profileErrors } from '../../src/components/auth/fields';
import { useEffect, useRef, useState } from 'react';
import { Feather } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar } from '../../src/components/Avatar';
import { PrimaryButton } from '../../src/components/ui/PrimaryButton';
import { restoreAccount, available } from '../../src/services/api/auth.api';
import { saveProfile } from '../../src/services/api/users.api';
import { uploadImage, discardUpload } from '../../src/services/api/media.api';

import { useColors, createThemedStyles, radius } from '../../src/theme/tokens';

export default function EditProfileScreen() {
  const colors = useColors();
  const styles = useStyles();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [username, setUsername] = useState('');
  const [avatar, setAvatarDraft] = useState('');
  const { errors, validate, clear, server } = useFieldErrors();
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'loading' | 'guest' | 'failed' | 'ready'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState('');
  const initialUsername = useRef('');
  const asset = useRef<ImagePicker.ImagePickerAsset | null>(null);
  const uploaded = useRef<string | null>(null);
  const locked = useRef(false);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/profile'));
  useEffect(() => {
    const controller = new AbortController();
    restoreAccount(controller.signal)
      .then((account) => {
        if (controller.signal.aborted) return;
        if (!account) {
          setPhase('guest');
          return;
        }
        setName(account.name);
        setUsername(account.username);
        setBio(account.bio ?? '');
        setAvatarDraft(account.avatar ?? '');
        initialUsername.current = account.username;
        setPhase('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setPhase('failed');
      });
    return () => {
      controller.abort();
      if (uploaded.current) void discardUpload(uploaded.current);
    };
  }, [attempt]);
  const pickAvatar = async () => {
    if (locked.current) return;
    clear('avatar_id');
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Allow photo access to choose a profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 1,
      });
      if (!result.canceled) {
        if (uploaded.current) void discardUpload(uploaded.current);
        uploaded.current = null;
        asset.current = result.assets[0];
        setAvatarDraft(result.assets[0].uri);
      }
    } catch {
      setError('Unable to open the photo library. Try again.');
    }
  };
  const save = async () => {
    if (locked.current || phase !== 'ready') return;
    setError('');
    if (!validate(profileErrors(name, username))) return;
    locked.current = true;
    setBusy('Saving...');
    try {
      if (
        username.toLowerCase() !== initialUsername.current &&
        !(await available(username, new AbortController().signal))
      ) {
        validate({ username: 'That username is already taken.' });
        return;
      }
      if (asset.current && !uploaded.current) {
        setBusy('Uploading photo...');
        uploaded.current = await uploadImage(asset.current, 'avatar');
        setBusy('Saving...');
      }
      await saveProfile({
        name: name.trim(),
        bio: bio.trim(),
        username: username.toLowerCase(),
        ...(uploaded.current ? { avatar_id: uploaded.current } : {}),
      });
      uploaded.current = null;
      close();
    } catch (e) {
      server(e, ['name', 'username', 'bio', 'avatar_id'], 'Unable to save changes.');
    } finally {
      locked.current = false;
      setBusy('');
    }
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Close editor"
            disabled={!!busy}
            onPress={close}
            style={styles.back}
          >
            <Feather name="x" size={19} color={colors.ink} />
          </Pressable>
          <Text style={styles.title}>Edit profile</Text>
          <Pressable disabled={!!busy || phase !== 'ready'} onPress={save} style={styles.done}>
            <Text style={styles.doneText}>Save</Text>
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {phase !== 'ready' ? (
            <View>
              {phase === 'loading' ? (
                <Loader />
              ) : (
                <Text style={styles.label}>
                  {phase === 'guest'
                    ? 'Sign in to edit your profile.'
                    : 'Unable to load your profile.'}
                </Text>
              )}
              {phase === 'failed' && (
                <PrimaryButton
                  title="Try again"
                  onPress={() => {
                    setPhase('loading');
                    setAttempt((n) => n + 1);
                  }}
                />
              )}
              {phase === 'guest' && (
                <PrimaryButton title="Sign in" onPress={() => router.push('/(auth)/sign-in')} />
              )}
            </View>
          ) : (
            <>
              <View style={styles.avatarArea}>
                {avatar ? (
                  <Avatar uri={avatar} size={88} />
                ) : (
                  <View
                    style={{
                      width: 88,
                      height: 88,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Feather name="user" size={48} color={colors.secondary} />
                  </View>
                )}
                <Pressable
                  accessibilityLabel="Choose profile photo"
                  disabled={!!busy}
                  onPress={pickAvatar}
                  style={styles.photoEdit}
                >
                  <Feather name="camera" size={14} color="#FFFFFF" />
                </Pressable>
                <Text onPress={pickAvatar} style={styles.changePhoto}>
                  Change photo
                </Text>
              </View>
              <FieldMessage message={error || errors.avatar_id} />
              <View style={styles.field}>
                <Text style={styles.label}>Display name</Text>
                <TextInput
                  accessibilityLabel="Display name"
                  editable={!busy}
                  value={name}
                  onChangeText={(value) => {
                    clear('name');
                    setName(value);
                  }}
                  style={styles.input}
                  maxLength={40}
                />
                <FieldMessage message={errors.name} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Username</Text>
                <TextInput
                  accessibilityLabel="Username"
                  editable={!busy}
                  maxLength={20}
                  value={username}
                  onChangeText={(value) => {
                    clear('username');
                    setUsername(value.replace(/^@/, ''));
                  }}
                  autoCapitalize="none"
                  style={styles.input}
                />
                <FieldMessage message={errors.username} />
              </View>
              <View style={styles.field}>
                <Text style={styles.label}>Bio</Text>
                <GrowingTextInput
                  minHeight={93}
                  maxHeight={160}
                  accessibilityLabel="Bio"
                  editable={!busy}
                  value={bio}
                  onChangeText={(value) => {
                    clear('bio');
                    setBio(value);
                  }}
                  maxLength={150}
                  style={[styles.input, styles.bio]}
                  placeholder="A little about you"
                  placeholderTextColor={colors.muted}
                />
                <FieldMessage message={errors.bio} />
                <Text style={styles.counter}>{bio.length}/150</Text>
              </View>
              <FieldMessage message={errors.form} />
              <PrimaryButton
                disabled={!!busy}
                title={busy || 'Save changes'}
                onPress={save}
                style={{ marginTop: 22 }}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles((colors) => ({
  safe: { flex: 1, backgroundColor: colors.canvas },
  header: {
    height: 55,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: colors.ink, fontSize: 15, fontWeight: '600' },
  done: { padding: 8 },
  doneText: { color: colors.brand, fontSize: 11, fontWeight: '700' },
  content: { paddingHorizontal: 22, paddingBottom: 30 },
  avatarArea: { alignItems: 'center', marginVertical: 20 },
  photoEdit: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.brand,
    borderWidth: 2,
    borderColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -24,
    marginLeft: 58,
  },
  changePhoto: { color: colors.brand, fontSize: 10, fontWeight: '600', marginTop: 8 },
  field: { marginTop: 15, gap: 7 },
  label: { color: colors.ink, fontSize: 10, fontWeight: '600' },
  input: {
    minHeight: 47,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 13,
    color: colors.ink,
    fontSize: 11,
  },
  bio: { fontSize: 14, lineHeight: 20, paddingTop: 12, paddingBottom: 20 },
  counter: { position: 'absolute', right: 10, bottom: 8, color: colors.muted, fontSize: 8 },
}));
