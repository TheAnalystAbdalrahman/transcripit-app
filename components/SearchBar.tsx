import { TextInput, View, StyleSheet } from 'react-native';
import { Search } from 'lucide-react-native';
import { useState, useEffect } from 'react';
import { config } from '@/constants/config';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

interface SearchBarProps {
  onSearch: (query: string) => void;
}

const ICON = 22;
const STROKE = 1.8;

export function SearchBar({ onSearch }: SearchBarProps) {
  const { colors } = useTheme();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      onSearch(query);
    }, config.searchDebounceMs);

    return () => clearTimeout(timer);
  }, [query, onSearch]);

  return (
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
        style={[styles.input, { color: colors.textPrimary }]}
      />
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
  input: {
    flex: 1,
    marginLeft: layout.spacing.sm,
    fontSize: 16,
    fontFamily: layout.font.body,
  },
});
