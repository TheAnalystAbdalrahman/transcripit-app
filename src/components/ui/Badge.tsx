import { Text, View, StyleSheet } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

export function Badge({ label }: { label: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: colors.surfaceElevated }]}>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: layout.spacing.sm,
    paddingVertical: 2,
    borderRadius: layout.radius.sm,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10,
    fontFamily: layout.font.bodyMedium,
  },
});
