import { describe, expect, it, jest } from '@jest/globals';
import { newSessionId, saveSession } from '@/services/sessionService';

// Supabase is the edge: its insert is replaced. The answers are the real ones, checked once against
// the project (2026-12-21): a second insert with the same id gives status 409, code 23505.
interface InsertResult {
  error: { code: string; message: string } | null;
}
const mockInsert = jest.fn<(row: object) => Promise<InsertResult>>();

jest.mock('@/services/supabase', () => ({
  supabase: { from: () => ({ insert: (row: object) => mockInsert(row) }) },
}));

const session = { id: 'id-1', startedAt: '2026-12-20T20:00:00Z', durationSeconds: 600, averageDb: 92, peakDb: 101, dosePercent: 12.5 };

describe('saveSession (offline-sessions Story_002)', () => {
  it('sends the id made on the phone with the session', async () => {
    mockInsert.mockResolvedValue({ error: null });

    await saveSession(session);

    expect(mockInsert).toHaveBeenCalledWith({
      id: 'id-1',
      started_at: '2026-12-20T20:00:00Z',
      duration_seconds: 600,
      average_db: 92,
      peak_db: 101,
      dose_percent: 12.5,
    });
  });

  it('counts "already exists" as saved, so a retry never stores it twice (AF-OFF-002)', async () => {
    mockInsert.mockResolvedValue({ error: { code: '23505', message: 'duplicate key value violates unique constraint' } });

    await expect(saveSession(session)).resolves.toBeUndefined();
  });

  it('says the phone is offline when the request never arrives', async () => {
    mockInsert.mockResolvedValue({ error: { code: '', message: 'TypeError: Network request failed' } });

    await expect(saveSession(session)).rejects.toThrow("You're offline");
  });

  it('reports other server errors', async () => {
    mockInsert.mockResolvedValue({ error: { code: '42501', message: 'permission denied' } });

    await expect(saveSession(session)).rejects.toThrow('Could not save this session.');
  });
});

describe('newSessionId', () => {
  it("uses Expo's id generator", () => {
    globalThis.expo.uuidv4 = () => '3b241101-e2bb-4255-8caf-4136c566a962';

    expect(newSessionId()).toBe('3b241101-e2bb-4255-8caf-4136c566a962');
  });
});
