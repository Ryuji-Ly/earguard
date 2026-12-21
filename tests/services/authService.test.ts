import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { updateDisplayName } from '@/services/authService';
import { useAuthStore } from '@/state/useAuthStore';

// Supabase is the edge here: its updateUser call is replaced, the service and store are real.
interface UpdateResult {
  data: { user: object | null };
  error: { status: number | undefined } | null;
}
const mockUpdateUser = jest.fn<(attributes: { data: { name: string } }) => Promise<UpdateResult>>();

jest.mock('@/services/supabase', () => ({
  supabase: { auth: { updateUser: (attributes: { data: { name: string } }) => mockUpdateUser(attributes) } },
}));

const savedUser = (name: string) => ({ id: 'user-1', email: 'demo@earguard.app', user_metadata: { name } });

describe('updateDisplayName (settings-profile Story_001)', () => {
  it('stores the name in the account metadata and gives back the updated user', async () => {
    mockUpdateUser.mockResolvedValue({ data: { user: savedUser('Alex') }, error: null });

    const user = await updateDisplayName('Alex');

    expect(mockUpdateUser).toHaveBeenCalledWith({ data: { name: 'Alex' } });
    expect(user).toEqual({ id: 'user-1', email: 'demo@earguard.app', name: 'Alex' });
  });

  it.each([undefined, 0])('says the server is unreachable when the request never arrives (status %j)', async (status) => {
    mockUpdateUser.mockResolvedValue({ data: { user: null }, error: { status } });

    await expect(updateDisplayName('Alex')).rejects.toThrow("Can't reach the server");
  });

  it('says the name could not be saved on a server error', async () => {
    mockUpdateUser.mockResolvedValue({ data: { user: null }, error: { status: 500 } });

    await expect(updateDisplayName('Alex')).rejects.toThrow('Could not save your name');
  });
});

describe('useAuthStore.updateName', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 'user-1', email: 'demo@earguard.app', name: 'Demo' }, isAuthenticated: true });
  });

  it('shows the new name once the account has it', async () => {
    mockUpdateUser.mockResolvedValue({ data: { user: savedUser('Alex') }, error: null });

    await useAuthStore.getState().updateName('Alex');

    expect(useAuthStore.getState().user?.name).toBe('Alex');
  });

  it('keeps the old name when saving fails (AF-SET-002)', async () => {
    mockUpdateUser.mockResolvedValue({ data: { user: null }, error: { status: 500 } });

    await expect(useAuthStore.getState().updateName('Alex')).rejects.toThrow();

    expect(useAuthStore.getState().user?.name).toBe('Demo');
  });
});
