import { useEffect } from 'react';
import { useMeterStore } from '@/state/useMeterStore';
import { MIN_SESSION_SECONDS, useSessionsStore } from '@/state/useSessionsStore';
import { Badge } from '@/components/primitives/Badge';
import { Screen } from '@/components/primitives/Screen';
import { Stack } from '@/components/primitives/Stack';
import { ScreenHeader } from '@/components/ScreenHeader';
import { DailyDoseCard } from '@/components/meter/DailyDoseCard';
import { ExposureAlertCard } from '@/components/meter/ExposureAlertCard';
import { DemoReadingPicker } from '@/components/meter/DemoReadingPicker';
import { LiveMeterControl } from '@/components/meter/LiveMeterControl';
import { SafeTimeCard } from '@/components/meter/SafeTimeCard';
import { SoundLevelGauge } from '@/components/meter/SoundLevelGauge';
import { SoundLevelGaugeSkeleton } from '@/components/meter/SoundLevelGaugeSkeleton';
import { SessionSummaryCard } from '@/components/sessions/SessionSummaryCard';

export default function MeterScreen() {
  const {
    mode,
    demoReadings,
    selectedDemoId,
    micStatus,
    liveDb,
    tally,
    activeAlert,
    selectDemo,
    startLive,
    stopLive,
    dismissAlert,
    openMicrophoneSettings,
  } = useMeterStore();
  const { lastSession, saveStatus, uploadError, uploadPending, sessions, pendingSessions, status, loadSessions } =
    useSessionsStore();
  const isLive = mode === 'live';
  const selected = demoReadings.find((reading) => reading.id === selectedDemoId);
  const db = isLive ? liveDb : selected?.db;

  // The daily dose card needs the earlier sessions: loaded once and cached, as on the History tab.
  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  return (
    <Screen padding="lg" testID="meter-screen">
      <Stack gap="lg">
        <ScreenHeader
          title="Sound meter"
          subtitle="How loud is it around you?"
          accessory={
            isLive
              ? <Badge label="Live" variant="success" testID="live-badge" />
              : <Badge label="Demo" variant="warning" testID="demo-badge" />
          }
        />
        {activeAlert !== undefined && <ExposureAlertCard alert={activeAlert} onDismiss={dismissAlert} />}
        {!isLive && lastSession !== undefined && saveStatus !== undefined && (
          <SessionSummaryCard
            session={lastSession}
            saveStatus={saveStatus}
            uploadError={uploadError}
            minSeconds={MIN_SESSION_SECONDS}
            onUploadNow={uploadPending}
          />
        )}
        {db !== undefined ? (
          <>
            <SoundLevelGauge db={db} />
            <SafeTimeCard db={db} />
          </>
        ) : (
          isLive && <SoundLevelGaugeSkeleton />
        )}
        <LiveMeterControl
          status={micStatus}
          tally={tally}
          onStart={startLive}
          onStop={stopLive}
          onOpenSettings={openMicrophoneSettings}
        />
        <DailyDoseCard
          sessions={[...sessions, ...pendingSessions]}
          liveDosePercent={(tally?.doseFraction ?? 0) * 100}
          historyUnavailable={status === 'error'}
        />
        {!isLive && (
          <DemoReadingPicker readings={demoReadings} selectedId={selectedDemoId} onSelect={selectDemo} />
        )}
      </Stack>
    </Screen>
  );
}
