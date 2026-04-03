import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

interface TimestampChipProps {
  time: string;
}

export function TimestampChip({ time }: TimestampChipProps) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: colors.timestampBg },
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: colors.timestamp },
        ]}
      >
        {time}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 11,
    fontFamily: layout.font.mono,
    letterSpacing: 0.5,
  },
});
