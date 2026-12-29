import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useColors } from '../theme/tokens';
import { request } from '../services/api/client';
import type { CommentRow } from '../services/api/posts.api';

export function ManageComment({
  item,
  reel = false,
  onChange,
}: {
  item: CommentRow;
  reel?: boolean;
  onChange: (saved: CommentRow | null) => void;
}) {
  const colors = useColors();
  const [mode, setMode] = useState<'view' | 'edit' | 'delete'>('view');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState(item.body);
  if (!item.owned) return null;
  const style = { color: colors.brand, fontSize: 12, paddingVertical: 6 };
  async function save() {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const path = (reel ? '/reel-comments/' : '/comments/') + item.id;
      if (mode === 'delete') {
        await request(path, { method: 'DELETE' });
        onChange(null);
      } else {
        const { data } = await request<{ data: CommentRow }>(path, {
          method: 'PATCH',
          body: { body: draft.trim() },
        });
        onChange(data);
      }
      setMode('view');
    } catch {
      setError('Could not update comment. Try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <View>
      {mode === 'edit' && (
        <TextInput
          accessibilityLabel="Edit comment text"
          value={draft}
          onChangeText={setDraft}
          maxLength={300}
          style={{ color: colors.ink, backgroundColor: colors.surface, padding: 8 }}
        />
      )}
      {!!error && <Text style={{ color: colors.error }}>{error}</Text>}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {mode === 'view' ? (
          <>
            <Text
              style={style}
              onPress={() => {
                setDraft(item.body);
                setMode('edit');
              }}
            >
              Edit comment
            </Text>
            <Text style={style} onPress={() => setMode('delete')}>
              Delete comment
            </Text>
          </>
        ) : (
          <>
            <Text
              style={style}
              disabled={busy || (mode === 'edit' && !draft.trim())}
              onPress={save}
            >
              {mode === 'delete' ? 'Confirm delete' : 'Save comment'}
            </Text>
            <Text
              style={style}
              disabled={busy}
              onPress={() => {
                setMode('view');
                setError('');
              }}
            >
              Cancel
            </Text>
          </>
        )}
      </View>
    </View>
  );
}
