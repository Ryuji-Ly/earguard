import { useState } from 'react';
import { Card } from '@/components/primitives/Card';
import { InputField } from '@/components/primitives/InputField';
import { Stack } from '@/components/primitives/Stack';
import { Text } from '@/components/primitives/Text';
import { StyledButton } from '@/components/StyledButton';
import { checkDisplayName } from '@/utils/displayName';

interface DisplayNameFormProps {
  currentName: string;
  // Saves the checked name; rejects with a message for the user when it fails.
  onSave: (name: string) => Promise<void>;
}

type SaveStatus = 'idle' | 'saving' | 'saved';

/**
 * Lets the user change their display name (settings-profile Story_001).
 * The text being typed is local UI state: it only matters on this form until it's saved.
 * Invalid names are refused before anything is sent (AF-SET-001); Save is off while the name
 * is unchanged (AF-SET-003); a failed save shows its message and keeps the old name (AF-SET-002).
 */
export function DisplayNameForm({ currentName, onSave }: DisplayNameFormProps) {
  const [draft, setDraft] = useState(currentName);
  const [error, setError] = useState<string | undefined>(undefined);
  const [status, setStatus] = useState<SaveStatus>('idle');

  const isUnchanged = draft.trim() === currentName;

  const handleChange = (text: string) => {
    setDraft(text);
    setError(undefined);
    setStatus('idle');
  };

  const handleSave = async () => {
    const check = checkDisplayName(draft);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setStatus('saving');
    try {
      await onSave(check.name);
      setDraft(check.name);
      setStatus('saved');
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Could not save your name. Please try again.');
      setStatus('idle');
    }
  };

  return (
    <Card testID="display-name-form">
      <Stack gap="md">
        <Text variant="heading" accessibilityRole="header">Account</Text>
        <InputField
          label="Display name"
          value={draft}
          onChangeText={handleChange}
          autoCapitalize="words"
          error={error}
          testID="display-name-input"
        />
        {status === 'saved' && (
          <Text variant="subtitle" tone="safe" testID="display-name-saved">Saved</Text>
        )}
        <StyledButton
          label="Save name"
          onPress={handleSave}
          isLoading={status === 'saving'}
          disabled={isUnchanged}
          testID="display-name-save"
        />
      </Stack>
    </Card>
  );
}
