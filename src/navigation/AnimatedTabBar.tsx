import React, { useEffect } from 'react';
import {
  View,
  Pressable,
  Text,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Home,
  Settings2,
  Library,
  Upload,
  type LucideIcon,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { tabBarTopShadow } from '@src/theme/shadowStyles';

const TAB_H = 72;
const ICON = 22;
const STROKE = 1.8;
const PILL_W = 36;
const ACTIVE_SCALE = 1.1;

/**
 * Icons by route name rather than by index. The previous
 * `index === 0 ? Home : Settings2` gave every tab past the first the settings
 * icon, so adding a third tab was silently wrong.
 */
const TAB_ICONS: Record<string, LucideIcon> = {
  index: Home,
  library: Library,
  upload: Upload,
  settings: Settings2,
};

function iconFor(routeName: string): LucideIcon {
  return TAB_ICONS[routeName] ?? Home;
}

/**
 * One tab. Extracted so each owns its own animated value.
 *
 * The previous implementation declared a fixed `scale0`/`scale1` pair and
 * indexed into them, because hooks cannot be called in a loop — which meant a
 * third tab read `undefined` as its animated style. Giving every tab its own
 * component instance is the idiomatic fix and scales to any number of tabs.
 */
function TabItem({
  routeName,
  label,
  isFocused,
  color,
  onPress,
}: {
  routeName: string;
  label: string;
  isFocused: boolean;
  color: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(isFocused ? ACTIVE_SCALE : 1);

  useEffect(() => {
    scale.value = withSpring(isFocused ? ACTIVE_SCALE : 1);
  }, [isFocused, scale]);

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const Icon = iconFor(routeName);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: isFocused }}
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.tab}
    >
      <Animated.View style={iconStyle}>
        <Icon size={ICON} color={color} strokeWidth={STROKE} />
      </Animated.View>
      <Text style={[styles.label, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function AnimatedTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  // Reactive, unlike the module-scope Dimensions.get('window') this replaced,
  // which was captured once at import and stayed wrong after a rotation.
  const { width: screenWidth } = useWindowDimensions();

  const tabCount = Math.max(1, state.routes.length);
  const tabSlot = screenWidth / tabCount;
  const activeIndex = state.index;
  const pillTarget = activeIndex * tabSlot + tabSlot / 2 - PILL_W / 2;

  const pillLeft = useSharedValue(pillTarget);

  useEffect(() => {
    pillLeft.value = withSpring(pillTarget, { damping: 18, stiffness: 180 });
  }, [pillTarget, pillLeft]);

  const pillStyle = useAnimatedStyle(() => ({
    left: pillLeft.value,
  }));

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
            <TabItem
              key={route.key}
              routeName={route.name}
              label={label}
              isFocused={isFocused}
              color={isFocused ? colors.tabActive : colors.tabInactive}
              onPress={onPress}
            />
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
