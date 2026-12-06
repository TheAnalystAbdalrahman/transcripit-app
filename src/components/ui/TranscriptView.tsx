import { useMemo } from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import { FlashList, FlashListRef } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import type { TranscriptSegment } from '@/types';
import type { ThemeColors } from '@src/theme/tokens';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { TimestampChip } from '@src/components/ui/TimestampChip';
import { formatSegmentTimestamp, shouldUseExtendedTimestamps } from '@/utils/timeFormat';

function isRTL(text: string): boolean {
  const rtlChars = /[\u0591-\u07FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlChars.test(text);
}

interface Props {
  segments: TranscriptSegment[];
  activeIndex: number;
  onSegmentPress: (start: number) => void;
  durationLabel: string;
  listRef: React.RefObject<FlashListRef<TranscriptSegment> | null>;
  searchQuery: string;
  filteredSegments: TranscriptSegment[];
  /** Called when the reader starts dragging the list by hand. */
  onUserScroll?: () => void;
}

export function TranscriptView({
  segments,
  activeIndex,
  onSegmentPress,
  durationLabel,
  listRef,
  searchQuery,
  filteredSegments,
  onUserScroll,
}: Props) {
  const { colors, isDark } = useTheme();
  // Filtered rows are the same objects as in `segments`, so identity maps a row
  // back to its playback index in O(1). The old per-row findIndex on start+text
  // was O(n) per row on every render, and confused repeated lines.
  const indexOf = useMemo(() => new Map(segments.map((s, i) => [s, i])), [segments]);
  const extended = useMemo(() => shouldUseExtendedTimestamps(durationLabel), [durationLabel]);

  return (
    <FlashList
      ref={listRef}
      style={{ flex: 1 }}
      data={filteredSegments}
      onScrollBeginDrag={onUserScroll}
      drawDistance={500}
      extraData={{ activeIndex, searchQuery, isDark }}
      keyExtractor={(item, index) => `${item.start}-${index}`}
      renderItem={({ item, index }) => {
        const active = indexOf.get(item) === activeIndex;
        const time = formatSegmentTimestamp(item.start, extended);
        const rowBg = !isDark
          ? index % 2 === 0
            ? colors.backgroundAlt
            : colors.surface
          : active
            ? colors.accentSoft
            : 'transparent';

        return (
          <SegmentRow
            text={item.text}
            time={time}
            active={active}
            rowBg={rowBg}
            colors={colors}
            onPress={() => onSegmentPress(item.start)}
          />
        );
      }}
      ListEmptyComponent={
        <View style={styles.empty}>
          <Text style={{ color: colors.textMuted }}>No results</Text>
        </View>
      }
    />
  );
}

function SegmentRow({
  text,
  time,
  active,
  rowBg,
  colors,
  onPress,
}: {
  text: string;
  time: string;
  active: boolean;
  rowBg: string;
  colors: ThemeColors;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${time}, ${text}`}
      accessibilityHint="Plays the video from this line"
      accessibilityState={{ selected: active }}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={[
        styles.row,
        {
          // Visible in both themes; light rows are white, so the old dark-only
          // wash left just the border to mark the current line.
          backgroundColor: active ? colors.activeLine : rowBg,
          // Start edge, so the marker sits on the reading side in RTL layouts.
          borderStartWidth: active ? 4 : 0,
          borderStartColor: active ? colors.accent : 'transparent',
        },
      ]}
    >
      <TimestampChip time={time} />
      <Text
        style={[
          styles.segmentText,
          {
            color: active ? colors.textPrimary : colors.textSecondary,
            textAlign: isRTL(text) ? 'right' : 'left',
            writingDirection: isRTL(text) ? 'rtl' : 'ltr',
          },
        ]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    padding: layout.spacing.md,
    gap: layout.spacing.sm,
    alignItems: 'flex-start',
  },
  // Reading text in Inter at a comfortable size; mono stays for timestamps.
  segmentText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 25,
    fontFamily: layout.font.body,
  },
  empty: {
    padding: layout.spacing.xl,
    alignItems: 'center',
  },
});
