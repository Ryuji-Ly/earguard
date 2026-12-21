import { StyleSheet, Switch, View } from 'react-native';
import { Stack } from '@/components/primitives/Stack';
import { Text } from '@/components/primitives/Text';
import { colors, spacing, touchTarget } from '@/theme';

interface SettingSwitchProps {
  label: string;
  description: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  testID: string;
}

// One on/off setting: a label with a short explanation and a switch, the familiar pattern for
// settings (settings-profile Story_002). The switch carries the label for screen readers (NFR-A11Y-001).
export function SettingSwitch({ label, description, value, onValueChange, disabled = false, testID }: SettingSwitchProps) {
  return (
    <View style={[styles.row, disabled && styles.disabled]}>
      <Stack gap="none" flex={1}>
        <Text>{label}</Text>
        <Text variant="subtitle">{description}</Text>
      </Stack>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.text}
        accessibilityLabel={label}
        accessibilityHint={description}
        testID={testID}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touchTarget,
  },
  disabled: { opacity: 0.5 },
});
