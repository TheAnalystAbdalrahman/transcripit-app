import { Pressable, Text, TextInput, View, StyleSheet } from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { config } from '@/constants/config';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

interface SearchBarProps {
  onSearch: (query: string) => void;
  /** Lines matching the current search, or null when not searching. Hidden at zero. */
  resultCount?: number | null;
}

const ICON = 22;
const STROKE = 1.8;

export function SearchBar({ onSearch, resultCount = null }: SearchBarProps) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, config.searchDebounceMs);

    return () => clearTimeout(timer);
  }, [query, onSearch]);

  const clear = () => {
    setQuery('');
    // Skip the debounce so the full transcript comes back at once.
    onSearch('');
  };

  return (
    <View>
      <View
        style={[
          styles.wrap,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <Search
          size={ICON}
          color={colors.textSecondary}
          strokeWidth={STROKE}
        />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search transcript..."
          placeholderTextColor={colors.textSecondary}
          accessibilityLabel="Search transcript"
          returnKeyType="search"
          autoCorrect={false}
          style={[styles.input, { color: colors.textPrimary }]}
        />
        {query ? (
          <Pressable
            onPress={clear}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <X size={18} color={colors.textSecondary} strokeWidth={2} />
          </Pressable>
        ) : null}
      </View>
      {/* At zero the list's empty state already says so. */}
      {resultCount ? (
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.count, { color: colors.textSecondary }]}
        >
          {resultCount === 1 ? '1 line matches' : `${resultCount} lines match`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.spacing.md,
    paddingVertical: layout.spacing.sm,
    marginHorizontal: layout.spacing.md,
    marginTop: layout.spacing.md,
    marginBottom: layout.spacing.sm,
    borderRadius: layout.radius.md,
    borderWidth: 1,
  },
  count: {
    marginHorizontal: layout.spacing.md,
    marginBottom: layout.spacing.sm,
    fontSize: 13,
    fontFamily: layout.font.body,
  },
  input: {
    flex: 1,
    marginLeft: layout.spacing.sm,
    fontSize: 16,
    fontFamily: layout.font.body,
  },
});
