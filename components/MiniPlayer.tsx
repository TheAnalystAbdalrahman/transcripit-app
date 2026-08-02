import { useCallback, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  LayoutChangeEvent,
  GestureResponderEvent,
  Platform,
} from 'react-native';
import { usePathname } from 'expo-router';
import Animated, { SlideInUp, SlideOutDown } from 'react-native-reanimated';
import {
  FastForward,
  Pause,
  Play,
  Rewind,
  X,
} from 'lucide-react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useAudio } from '@src/context/AudioContext';
import { formatSegmentTimestamp } from '@/utils/timeFormat';

const THUMB = 40;
const ICON = 22;
const STROKE = 1.8;

function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const useExtended = s >= 3600;
  return formatSegmentTimestamp(s, useExtended);
}

export type MiniPlayerPlacement = 'tabBar' | 'transcript';

export function MiniPlayer({
  placement = 'tabBar',
}: {
  placement?: MiniPlayerPlacement;
} = {}) {
  const pathname = usePathname();
  const { colors } = useTheme();
  const {
    currentVideoId,
    currentTitle,
    currentThumbnail,
    position,
    duration,
    isPlaying,
    pause,
    play,
    seekTo,
    skipBack,
    skipForward,
    stop,
  } = useAudio();

  const [barWidth, setBarWidth] = useState(0);

  const onBarLayout = useCallback((e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  }, []);

  const onBarPress = useCallback(
    (e: GestureResponderEvent) => {
      if (!barWidth || duration <= 0) return;
      const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / barWidth));
      void seekTo(ratio * duration);
    },
    [barWidth, duration, seekTo]
  );

  // Both early returns must stay below every hook call. The transcript screen
  // renders its own MiniPlayer, so the tab-bar copy hides there — bailing out
  // before the hooks above would change hook count between renders and throw.
  if (placement === 'tabBar' && pathname.includes('transcript')) {
    return null;
  }

  if (Platform.OS === 'web') {
    return null;
  }

  const progress =
    currentVideoId && duration > 0 ? Math.min(1, position / duration) : 0;

  return currentVideoId ? (
    <Animated.View
      entering={SlideInUp.springify().damping(18).stiffness(220)}
      exiting={SlideOutDown.duration(250)}
      style={[
        styles.wrap,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
      ]}
    >
      <View style={styles.row1}>
        {currentThumbnail ? (
          <Image
            source={{ uri: currentThumbnail }}
            style={[styles.thumb, { borderRadius: layout.radius.sm }]}
          />
        ) : (
          <View
            style={[
              styles.thumb,
              styles.thumbPlaceholder,
              { borderColor: colors.border, borderRadius: layout.radius.sm },
            ]}
          />
        )}
        <View style={styles.titleCol}>
          <Text
            style={[styles.title, { color: colors.textPrimary }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {currentTitle ?? 'Playing'}
          </Text>
          <Text style={[styles.times, { color: colors.textSecondary }]}>
            {formatClock(position)} / {formatClock(duration)}
          </Text>
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable
          onPress={() => void skipBack()}
          hitSlop={8}
          style={styles.ctrlBtn}
          accessibilityLabel="Back 15 seconds"
        >
          <Rewind size={ICON} color={colors.textPrimary} strokeWidth={STROKE} />
        </Pressable>
        <Pressable
          onPress={() => void (isPlaying ? pause() : play())}
          hitSlop={8}
          style={styles.ctrlBtn}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        >
          {isPlaying ? (
            <Pause size={ICON} color={colors.accent} strokeWidth={STROKE} />
          ) : (
            <Play size={ICON} color={colors.accent} strokeWidth={STROKE} />
          )}
        </Pressable>
        <Pressable
          onPress={() => void skipForward()}
          hitSlop={8}
          style={styles.ctrlBtn}
          accessibilityLabel="Forward 15 seconds"
        >
          <FastForward size={ICON} color={colors.textPrimary} strokeWidth={STROKE} />
        </Pressable>
        <Pressable
          onPress={() => void stop()}
          hitSlop={8}
          style={styles.ctrlBtn}
          accessibilityLabel="Stop and close"
        >
          <X size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
        </Pressable>
      </View>

      <Pressable
        onPress={onBarPress}
        onLayout={onBarLayout}
        style={[styles.track, { backgroundColor: colors.border }]}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              width: `${progress * 100}%`,
              backgroundColor: colors.accent,
            },
          ]}
        />
      </Pressable>
    </Animated.View>
  ) : null;
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: layout.spacing.md,
    paddingTop: layout.spacing.sm,
    paddingBottom: layout.spacing.sm,
    gap: layout.spacing.sm,
  },
  row1: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
  thumb: {
    width: THUMB,
    height: THUMB,
  },
  thumbPlaceholder: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  titleCol: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontFamily: layout.font.bodySemiBold,
  },
  times: {
    fontSize: 12,
    fontFamily: layout.font.mono,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: layout.spacing.xs,
  },
  ctrlBtn: {
    padding: 6,
  },
  track: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 2,
  },
});
