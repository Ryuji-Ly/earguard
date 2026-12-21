import { useEffect } from 'react';
import { Redirect, Tabs } from 'expo-router';
import { useAuthStore } from '@/state/useAuthStore';
import { useSessionsStore } from '@/state/useSessionsStore';
import { AppTabBar } from '@/components/AppTabBar';
import { LoadingScreen } from '@/components/LoadingScreen';

export default function AppLayout() {
  const isRestoring = useAuthStore((state) => state.isRestoring);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const uploadPending = useSessionsStore((state) => state.uploadPending);

  // At app start and after login: upload sessions that were kept on the phone (offline-sessions Story_002).
  useEffect(() => {
    if (isAuthenticated) void uploadPending();
  }, [isAuthenticated, uploadPending]);

  // Wait for the saved-session check, otherwise a logged-in user would flash to /login.
  if (isRestoring) return <LoadingScreen message="Loading…" testID="session-loading" />;
  if (!isAuthenticated) return <Redirect href="/login" />;

  // Since the Expo SDK upgrade (Story_001) a navigator only shows the screens declared here.
  // details/[id] is the boilerplate's example route; it has no tab of its own but stays reachable.
  return (
    <Tabs tabBar={() => <AppTabBar />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="history" />
      <Tabs.Screen name="learn" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="details/[id]" />
    </Tabs>
  );
}
