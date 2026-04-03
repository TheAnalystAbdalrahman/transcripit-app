import { TouchableOpacity, Text, View, Image } from 'react-native';
import { HistoryItem as HistoryItemType } from '@/types';
import { useTheme } from '@src/theme/ThemeContext';
import * as Haptics from 'expo-haptics';

interface HistoryItemProps {
  item: HistoryItemType;
  onPress: () => void;
}

export function HistoryItem({ item, onPress }: HistoryItemProps) {
  const { isDark } = useTheme();

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      className={`flex-row p-3 mb-3 rounded-xl ${
        isDark ? 'bg-surface-elevated' : 'bg-white'
      }`}
      style={{
        shadowColor: isDark ? 'transparent' : '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
      }}
    >
      <Image
        source={{ uri: item.thumbnail }}
        className="w-32 h-20 rounded-lg bg-surface-highlight"
        resizeMode="cover"
      />
      <View className="flex-1 ml-3 justify-center">
        <Text
          numberOfLines={2}
          className={`text-base font-medium mb-1 ${
            isDark ? 'text-text-primary-dark' : 'text-text-primary-light'
          }`}
        >
          {item.title}
        </Text>
        <Text
          className={`text-sm ${
            isDark ? 'text-text-secondary-dark' : 'text-text-secondary-light'
          }`}
        >
          {item.duration}
        </Text>
      </View>
    </TouchableOpacity>
  );
}
