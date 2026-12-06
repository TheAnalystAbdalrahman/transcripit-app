import { View, Text, Pressable, StyleSheet } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Trash2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import type { HistoryItem } from '@/types';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { TimestampChip } from '@src/components/ui/TimestampChip';
import { formatTimeAgo } from '@src/utils/time';

const ICON = 22;
const STROKE = 1.8;

export function VideoCard({
  item,
  index,
  onPress,
  onDelete,
  embedded,
  isLast,
}: {
  item: HistoryItem;
  index: number;
  onPress: () => void;
  onDelete: () => void;
  embedded?: boolean;
  isLast?: boolean;
}) {
  const { colors, isDark } = useTheme();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const rowBg = !isDark
    ? index % 2 === 0
      ? colors.backgroundAlt
      : colors.surface
    : colors.surface;

  const renderRight = () => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Remove ${item.title} from recent videos`}
      onPress={() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        onDelete();
      }}
      style={[
        styles.trashWrap,
        // Danger colour, not the brand accent: this removes something.
        { backgroundColor: colors.error },
        embedded && { marginBottom: 0 },
      ]}
    >
      <Trash2 size={ICON} color={colors.textOnAccent} strokeWidth={STROKE} />
    </Pressable>
  );

  return (
    <Animated.View entering={FadeInUp.delay(index * 60).springify()}>
      <ReanimatedSwipeable renderRightActions={renderRight} overshootRight={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${formatTimeAgo(item.timestamp)}`}
          accessibilityHint="Opens the transcript"
          // Swiping is not available to screen-reader or switch users, so the
          // delete action is also offered in the accessibility actions menu.
          accessibilityActions={[
            { name: 'activate' },
            { name: 'delete', label: 'Remove from recent videos' },
          ]}
          onAccessibilityAction={(event) => {
            if (event.nativeEvent.actionName === 'delete') onDelete();
            else if (event.nativeEvent.actionName === 'activate') onPress();
          }}
          onPressIn={() => {
            scale.value = withSpring(0.97);
          }}
          onPressOut={() => {
            scale.value = withSpring(1);
          }}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onPress();
          }}
        >
          <Animated.View
            style={[
              styles.row,
              animStyle,
              {
                backgroundColor: rowBg,
                borderBottomColor: colors.border,
                borderBottomWidth:
                  embedded && !isLast ? StyleSheet.hairlineWidth : 0,
                paddingHorizontal: layout.spacing.md,
                paddingVertical: layout.spacing.md,
                marginBottom: embedded ? 0 : layout.spacing.sm,
                borderRadius: embedded ? 0 : layout.radius.md,
                borderWidth: embedded ? 0 : 1,
                borderColor: embedded ? 'transparent' : colors.border,
              },
            ]}
          >
            <TimestampChip time={item.duration} />
            <View style={styles.textCol}>
              <Text
                style={[styles.title, { color: colors.textPrimary }]}
                numberOfLines={2}
              >
                {item.title}
              </Text>
              <Text style={[styles.sub, { color: colors.textSecondary }]}>
                {formatTimeAgo(item.timestamp)}
              </Text>
            </View>
          </Animated.View>
        </Pressable>
      </ReanimatedSwipeable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: layout.spacing.sm,
  },
  textCol: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontSize: 14,
    fontFamily: layout.font.bodyMedium,
  },
  sub: {
    fontSize: 12,
    fontFamily: layout.font.body,
    marginTop: 4,
  },
  trashWrap: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 72,
    marginBottom: layout.spacing.sm,
    borderTopRightRadius: layout.radius.lg,
    borderBottomRightRadius: layout.radius.lg,
  },
});
