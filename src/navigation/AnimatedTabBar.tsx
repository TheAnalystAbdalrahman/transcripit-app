import React, { useEffect } from 'react';
import {
  View,
  Pressable,
  Text,
  StyleSheet,
  Dimensions,
  Platform,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Home, Settings2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { tabBarTopShadow } from '@src/theme/shadowStyles';

const { width: SCREEN_W } = Dimensions.get('window');
const TAB_H = 72;
const ICON = 22;
const STROKE = 1.8;
const PILL_W = 36;

export function AnimatedTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const tabCount = state.routes.length;
  const tabSlot = SCREEN_W / tabCount;
  const activeIndex = state.index;

  const pillLeft = useSharedValue(
    activeIndex * tabSlot + tabSlot / 2 - PILL_W / 2
  );

  useEffect(() => {
    pillLeft.value = withSpring(
      activeIndex * tabSlot + tabSlot / 2 - PILL_W / 2,
      { damping: 18, stiffness: 180 }
    );
  }, [activeIndex, tabSlot, pillLeft]);

  const pillStyle = useAnimatedStyle(() => ({
    left: pillLeft.value,
  }));

  const scale0 = useSharedValue(activeIndex === 0 ? 1.1 : 1);
  const scale1 = useSharedValue(activeIndex === 1 ? 1.1 : 1);

  useEffect(() => {
    scale0.value = withSpring(activeIndex === 0 ? 1.1 : 1);
    scale1.value = withSpring(activeIndex === 1 ? 1.1 : 1);
  }, [activeIndex, scale0, scale1]);

  const a0 = useAnimatedStyle(() => ({
    transform: [{ scale: scale0.value }],
  }));
  const a1 = useAnimatedStyle(() => ({
    transform: [{ scale: scale1.value }],
  }));
  const iconStyles = [a0, a1];

  return (
    <View
      style={[
        styles.wrap,
        {
          paddingBottom: Math.max(insets.bottom, 8),
          borderTopColor: colors.navBorder,
          backgroundColor: colors.navBackground,
          ...tabBarTopShadow(isDark),
        },
      ]}
    >
      <View style={styles.bar}>
        <Animated.View
          style={[
            styles.pill,
            { backgroundColor: colors.tabActive, width: PILL_W },
            pillStyle,
          ]}
        />
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const label = descriptors[route.key].options.title ?? route.name;
          const color = isFocused ? colors.tabActive : colors.tabInactive;

          const onPress = () => {
            Haptics.selectionAsync();
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              onPress={onPress}
              style={styles.tab}
            >
              <Animated.View style={iconStyles[index]}>
                {index === 0 ? (
                  <Home size={ICON} color={color} strokeWidth={STROKE} />
                ) : (
                  <Settings2 size={ICON} color={color} strokeWidth={STROKE} />
                )}
              </Animated.View>
              <Text style={[styles.label, { color }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    minHeight: TAB_H,
    overflow: Platform.OS === 'ios' ? 'visible' : 'hidden',
  },
  bar: {
    height: TAB_H - 8,
    flexDirection: 'row',
    position: 'relative',
  },
  pill: {
    position: 'absolute',
    bottom: 6,
    height: 3,
    borderRadius: layout.radius.full,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  label: {
    fontSize: 11,
    fontFamily: layout.font.bodyMedium,
  },
});
