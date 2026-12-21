import { EmptyState } from '@/components/primitives/EmptyState';
import { Skeleton } from '@/components/primitives/Skeleton';
import { Stack } from '@/components/primitives/Stack';
import { Text } from '@/components/primitives/Text';
import { StyledButton } from '@/components/StyledButton';
import { SessionCard } from './SessionCard';
import { radius } from '@/theme';
import type { LoadStatus } from '@/types/LoadStatus';
import type { MeasurementSession } from '@/types/MeasurementSession';
import { buildHistory } from '@/utils/pendingSessions';

interface SessionListProps {
  sessions: MeasurementSession[];
  // On the phone, not uploaded yet (offline-sessions).
  pendingSessions: MeasurementSession[];
  status: LoadStatus;
  errorMessage?: string;
  deletingId?: string;
  deleteError?: string;
  onRetry: () => void;
  onDelete: (id: string) => void;
  onStartMeasuring: () => void;
}

// The history: loading, error, empty (new user) and filled states.
// Waiting sessions are shown together with the uploaded ones, marked (offline-sessions Story_002).
export function SessionList({
  sessions,
  pendingSessions,
  status,
  errorMessage,
  deletingId,
  deleteError,
  onRetry,
  onDelete,
  onStartMeasuring,
}: SessionListProps) {
  const entries = buildHistory(sessions, pendingSessions);

  // Sessions saved this visit are shown right away, even before the history has loaded.
  if ((status === 'idle' || status === 'loading') && entries.length === 0) {
    return (
      <Stack gap="md" testID="sessions-loading">
        <Skeleton height={120} borderRadius={radius.md} />
        <Skeleton height={120} borderRadius={radius.md} />
        <Skeleton height={120} borderRadius={radius.md} />
      </Stack>
    );
  }

  if (status === 'error' && entries.length === 0) {
    return (
      <EmptyState
        icon="cloud-offline-outline"
        title="Couldn't load your history"
        description={errorMessage ?? 'Check your connection and try again.'}
        action={<StyledButton label="Try again" onPress={onRetry} variant="secondary" testID="sessions-retry" />}
        testID="sessions-error"
      />
    );
  }

  if (entries.length === 0) {
    return (
      <EmptyState
        icon="pulse-outline"
        title="No sessions yet"
        description="Measure live on the Meter tab. When you stop, the session is saved here."
        action={<StyledButton label="Start measuring" onPress={onStartMeasuring} testID="sessions-start" />}
        testID="sessions-empty"
      />
    );
  }

  return (
    <Stack gap="md" testID="sessions-list">
      {/* Waiting sessions can be shown without a connection; the rest of the history can't (AF-OFF-005). */}
      {status === 'error' && (
        <Stack gap="sm" testID="sessions-load-error">
          <Text tone="caution">{errorMessage ?? "Couldn't load the rest of your history."}</Text>
          <StyledButton label="Try again" onPress={onRetry} variant="secondary" testID="sessions-retry" />
        </Stack>
      )}
      {deleteError !== undefined && (
        <Text tone="danger" testID="sessions-delete-error">{deleteError}</Text>
      )}
      {entries.map(({ session, waiting }) => (
        <SessionCard
          key={session.id}
          session={session}
          waiting={waiting}
          isDeleting={session.id === deletingId}
          onDelete={() => onDelete(session.id)}
        />
      ))}
    </Stack>
  );
}
