import { useMemo } from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import { FlashList, FlashListRef } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import type { TranscriptSegment } from '@/types';
import type { ThemeColors } from '@src/theme/tokens';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { TimestampChip } from '@src/components/ui/TimestampChip';
import { formatSegmentTimestamp, shouldUseExtendedTimestamps } from '@src/utils/time';
import { isRTL } from '@src/utils/rtl';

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
            highlight={searchQuery}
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
          <Text
            style={[styles.emptyTitle, { color: colors.textPrimary, fontFamily: layout.font.bodyMedium }]}
          >
            {searchQuery.trim() ? `No lines match “${searchQuery.trim()}”` : 'No lines to show'}
          </Text>
          {searchQuery.trim() ? (
            <Text style={[styles.emptyHint, { color: colors.textSecondary, fontFamily: layout.font.body }]}>
              Try a shorter word or check the spelling.
            </Text>
          ) : null}
        </View>
      }
    />
  );
}

/**
 * Finds every case-insensitive occurrence of `query` in `text`, as [start, end) offsets into
 * `text` itself. Matching on `text.toLowerCase()` and slicing `text` with those offsets breaks
 * when lowercasing changes a string's length (Turkish "İ" lowercases to two code units).
 */
function findMatches(text: string, query: string): [number, number][] {
  const needle = query.trim();
  if (!needle) return [];
  const pattern = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu');
  const matches: [number, number][] = [];
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    matches.push([start, start + match[0].length]);
  }
  return matches;
}

/** Renders `text` with every case-insensitive occurrence of `query` highlighted. */
function HighlightedText({ text, query, color }: { text: string; query: string; color: string }) {
  const matches = findMatches(text, query);
  if (matches.length === 0) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  let from = 0;
  for (const [start, end] of matches) {
    if (start > from) parts.push(text.slice(from, start));
    parts.push(
      <Text key={start} style={{ backgroundColor: color }}>
        {text.slice(start, end)}
      </Text>
    );
    from = end;
  }
  if (from < text.length) parts.push(text.slice(from));
  return <>{parts}</>;
}

function SegmentRow({
  text,
  highlight,
  time,
  active,
  rowBg,
  colors,
  onPress,
}: {
  text: string;
  highlight: string;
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
        <HighlightedText text={text} query={highlight} color={colors.searchHighlight} />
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
  emptyTitle: {
    fontSize: 15,
    textAlign: 'center',
  },
  emptyHint: {
    marginTop: layout.spacing.xs,
    fontSize: 14,
    textAlign: 'center',
  },
});
