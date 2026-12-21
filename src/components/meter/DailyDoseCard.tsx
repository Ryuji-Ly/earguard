import { StyleSheet, View } from 'react-native';
import { Card } from '@/components/primitives/Card';
import { Icon, type IconName } from '@/components/primitives/Icon';
import { Row } from '@/components/primitives/Row';
import { Stack } from '@/components/primitives/Stack';
import { Text, type TextTone } from '@/components/primitives/Text';
import { colors, radius } from '@/theme';
import { doseInLast24Hours, getDoseAdvice } from '@/utils/dailyDose';
import { formatDose, type DoseLevel } from '@/utils/exposure';
import type { MeasurementSession } from '@/types/MeasurementSession';

interface DailyDoseCardProps {
  // Uploaded and waiting sessions; the card counts those of the last 24 hours.
  sessions: MeasurementSession[];
  // Dose of the running measurement so far, 0 when not measuring.
  liveDosePercent: number;
  // True when the history couldn't be loaded: only what's on the phone is counted (AF-DAY-002).
  historyUnavailable: boolean;
}

interface LevelStyle {
  icon: IconName;
  tone: TextTone;
  color: string;
}

// Shown with an icon and words, never with colour alone.
const levelStyles: Record<DoseLevel, LevelStyle> = {
  low: { icon: 'checkmark-circle', tone: 'safe', color: colors.safe },
  high: { icon: 'alert-circle', tone: 'caution', color: colors.caution },
  over: { icon: 'pause-circle', tone: 'danger', color: colors.danger },
};

/**
 * The share of the daily dose used in the last 24 hours: earlier sessions plus the running
 * measurement (daily-dose Story_001). The window moves with the time the card is shown.
 */
export function DailyDoseCard({ sessions, liveDosePercent, historyUnavailable }: DailyDoseCardProps) {
  const total = doseInLast24Hours(sessions, new Date()) + liveDosePercent;
  const advice = getDoseAdvice(total);
  const style = levelStyles[advice.level];

  return (
    <Card testID="daily-dose-card">
      <Stack gap="sm">
        <Text variant="subtitle">Daily dose, last 24 hours</Text>
        <Row gap="sm">
          <Icon name={style.icon} size={22} color={style.color} />
          <Text variant="heading" tone={style.tone} testID="daily-dose-value">{formatDose(total)}</Text>
        </Row>
        {/* Visual only; the number above is what screen readers announce. */}
        <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.fill, { width: `${Math.min(total, 100)}%`, backgroundColor: style.color }]} />
        </View>
        <Text testID="daily-dose-advice">{advice.message}</Text>
        {historyUnavailable && (
          <Text variant="subtitle" testID="daily-dose-offline">
            Offline: only sessions on this phone are counted.
          </Text>
        )}
      </Stack>
    </Card>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 8,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill },
});
