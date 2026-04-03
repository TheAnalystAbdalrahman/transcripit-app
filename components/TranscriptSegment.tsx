import { TouchableOpacity, Text, View } from 'react-native';
import { useTheme } from '@src/theme/ThemeContext';
import * as Haptics from 'expo-haptics';
import * as ExpoClipboard from 'expo-clipboard';
import { formatSegmentTimestamp } from '@/utils/timeFormat';

interface TranscriptSegmentProps {
  start: number;
  text: string;
  isActive: boolean;
  useExtendedTimestamps: boolean;
  onPress: (startTime: number) => void;
}

export function TranscriptSegment({
  start,
  text,
  isActive,
  useExtendedTimestamps,
  onPress,
}: TranscriptSegmentProps) {
  const { isDark } = useTheme();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress(start);
  };

  const handleLongPress = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const line = `[${formatSegmentTimestamp(start, useExtendedTimestamps)}] ${text}`;
    await ExpoClipboard.setStringAsync(line);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      onLongPress={handleLongPress}
      delayLongPress={400}
      className={`flex-row p-4 ${
        isActive
          ? isDark
            ? 'bg-active-segment border-l-4 border-primary'
            : 'bg-active-segment-light border-l-4 border-primary'
          : ''
      }`}
    >
      <View
        className={`px-3 py-1 rounded-md self-start ${
          isDark ? 'bg-accent-timestamp-bg' : 'bg-accent-timestamp-light-bg'
        }`}
      >
        <Text
          className="text-accent-timestamp text-[13px]"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          {formatSegmentTimestamp(start, useExtendedTimestamps)}
        </Text>
      </View>
      <Text
        className={`flex-1 ml-3 text-base leading-6 ${
          isActive
            ? isDark
              ? 'text-text-primary-dark'
              : 'text-text-primary-light'
            : isDark
              ? 'text-text-secondary-dark'
              : 'text-text-secondary-light'
        }`}
      >
        {text}
      </Text>
    </TouchableOpacity>
  );
}
