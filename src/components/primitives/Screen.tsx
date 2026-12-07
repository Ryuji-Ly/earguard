import { KeyboardAvoidingView, RefreshControl, ScrollView, View, StyleSheet } from 'react-native';
import { colors, spacing } from '@/theme';

type ScreenPadding = 'none' | 'sm' | 'md' | 'lg';

interface ScreenProps {
  children: React.ReactNode;
  padding?: ScreenPadding;
  scrollable?: boolean;
  // Pull-to-refresh: pass both to enable it (only on scrollable screens).
  refreshing?: boolean;
  onRefresh?: () => void;
  testID?: string;
}

/**
 * Base container for every page.
 *
 * Scrollable screens are wrapped in a KeyboardAvoidingView (Story_002): Android apps draw
 * edge-to-edge since the Expo SDK upgrade, so the window no longer shrinks for the keyboard and
 * it covered the lower form fields. The added padding makes room for the keyboard, and the scroll
 * view can then bring the focused field into view. On the web this renders as a plain View.
 */
export function Screen({ children, padding = 'md', scrollable = true, refreshing = false, onRefresh, testID }: ScreenProps) {
  if (!scrollable) {
    return (
      <View style={[styles.container, paddingStyles[padding]]} testID={testID}>
        {children}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, paddingStyles[padding]]}
        // A tap on a button while the keyboard is open presses the button straight away
        // instead of only closing the keyboard.
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh !== undefined ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
          ) : undefined
        }
        testID={testID}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1 },
});

const paddingStyles = StyleSheet.create({
  none: { padding: spacing.none },
  sm: { padding: spacing.sm },
  md: { padding: spacing.md },
  lg: { padding: spacing.lg },
});
