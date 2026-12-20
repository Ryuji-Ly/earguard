import { Card } from '@/components/primitives/Card';
import { Icon, type IconName } from '@/components/primitives/Icon';
import { Row } from '@/components/primitives/Row';
import { Stack } from '@/components/primitives/Stack';
import { Text } from '@/components/primitives/Text';
import { StyledButton } from '@/components/StyledButton';
import { colors } from '@/theme';
import { getAlertContent } from '@/utils/exposureAlerts';
import type { ExposureAlert } from '@/types/ExposureAlert';

interface ExposureAlertCardProps {
  alert: ExposureAlert;
  onDismiss: () => void;
}

const alertIcon: Record<ExposureAlert, IconName> = {
  earplugs: 'ear',
  break: 'pause-circle',
};

// The warning on the Meter tab: same text as the notification, for when that was missed or not
// allowed, and the only warning in the PWA (exposure-notifications Story_001).
export function ExposureAlertCard({ alert, onDismiss }: ExposureAlertCardProps) {
  const { title, message } = getAlertContent(alert);

  return (
    <Card variant="danger" testID="exposure-alert">
      <Stack gap="md">
        <Row gap="sm">
          <Icon name={alertIcon[alert]} size={22} color={colors.danger} />
          <Text variant="heading" tone="danger" testID="exposure-alert-title">{title}</Text>
        </Row>
        <Text testID="exposure-alert-message">{message}</Text>
        <StyledButton label="Got it" onPress={onDismiss} variant="secondary" testID="exposure-alert-dismiss" />
      </Stack>
    </Card>
  );
}
