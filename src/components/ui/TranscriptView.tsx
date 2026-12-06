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
}

export function TranscriptView({
  segments,
  activeIndex,
  onSegmentPress,
  durationLabel,
  listRef,
  searchQuery,
  filteredSegments,
}: Props) {
  const { colors, isDark } = useTheme();

  return (
    <FlashList
      ref={listRef}
      style={{ flex: 1 }}
      data={filteredSegments}
      drawDistance={500}
      extraData={{ activeIndex, searchQuery, isDark }}
      keyExtractor={(item, index) => `${item.start}-${index}`}
      renderItem={({ item, index }) => {
        const actualIndex = segments.findIndex(
          (s) => s.start === item.start && s.text === item.text
        );
        const active = actualIndex === activeIndex;
        const extended = shouldUseExtendedTimestamps(durationLabel);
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
            isDark={isDark}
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

/** Renders `text` with every case-insensitive occurrence of `query` highlighted. */
function HighlightedText({ text, query, color }: { text: string; query: string; color: string }) {
  const needle = query.trim().toLowerCase();
  if (!needle) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  const lower = text.toLowerCase();
  let from = 0;
  let at = lower.indexOf(needle);
  while (at !== -1) {
    if (at > from) parts.push(text.slice(from, at));
    parts.push(
      <Text key={at} style={{ backgroundColor: color }}>
        {text.slice(at, at + needle.length)}
      </Text>
    );
    from = at + needle.length;
    at = lower.indexOf(needle, from);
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
  isDark,
  onPress,
}: {
  text: string;
  highlight: string;
  time: string;
  active: boolean;
  rowBg: string;
  colors: ThemeColors;
  isDark: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      style={[
        styles.row,
        {
          backgroundColor:
            isDark && active ? colors.accentSoft : rowBg,
          borderLeftWidth: active ? 4 : 0,
          borderLeftColor: active ? colors.accent : 'transparent',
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
  segmentText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    fontFamily: layout.font.mono,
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
