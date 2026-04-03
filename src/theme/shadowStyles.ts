import { Platform, ViewStyle } from 'react-native';

export function cardShadowStyle(isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return isDark
      ? {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.4,
          shadowRadius: 14,
        }
      : {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.08,
          shadowRadius: 10,
        };
  }
  return { elevation: isDark ? 8 : 4 };
}

export function tabBarTopShadow(isDark: boolean): ViewStyle {
  if (Platform.OS === 'ios') {
    return {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: -2 },
      shadowOpacity: isDark ? 0.35 : 0.06,
      shadowRadius: 6,
    };
  }
  return { elevation: 12 };
}
