import { StyleSheet, Text, View } from 'react-native';
import { WifiOff } from 'lucide-react-native';
import Animated, { SlideInUp, SlideOutUp } from 'react-native-reanimated';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { useNetworkStatus } from '@src/hooks/useNetworkStatus';

/**
 * Renders nothing while online. Placed at the top of a screen so the user learns
 * why a fetch failed before blaming the app — transcripts, translation, and
 * audio all require the network, and none of it is cached locally.
 */
export function OfflineBanner() {
  const { colors } = useTheme();
  const { isOffline } = useNetworkStatus();

  if (!isOffline) return null;

  return (
    <Animated.View
      entering={SlideInUp.springify().damping(18)}
      exiting={SlideOutUp.duration(200)}
      style={[styles.wrap, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
    >
      <View style={styles.row}>
        <WifiOff size={15} color={colors.warning} strokeWidth={2} />
        <Text style={[styles.text, { color: colors.textSecondary, fontFamily: layout.font.body }]}>
          No connection. Transcripts need the network.
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: layout.radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: layout.spacing.sm,
    paddingHorizontal: layout.spacing.md,
    marginBottom: layout.spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
  text: {
    fontSize: 13,
    flexShrink: 1,
  },
});
