import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  /** Optional icon shown before the title. */
  icon?: ReactNode;
  children: ReactNode;
}

/**
 * The one modal sheet the app uses: a dimmed backdrop, a handle, a title, the
 * caller's content and a Cancel button, sitting above the home indicator.
 *
 * Android back, a tap on the backdrop and Cancel all call `onClose`. The sheet
 * is marked `accessibilityViewIsModal`, so VoiceOver stays inside it. The
 * backdrop is a sibling of the sheet, not its parent, so it never hides the
 * sheet's controls from screen readers. The slide-in follows the system
 * Reduce Motion setting (Reanimated's default).
 */
export function BottomSheet({ visible, onClose, title, icon, children }: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay }]}
        />
        <Animated.View
          entering={SlideInDown.duration(260)}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              paddingBottom: layout.spacing.lg + insets.bottom,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: colors.border }]} />

          <View style={styles.header}>
            {icon}
            <Text
              accessibilityRole="header"
              style={[styles.title, { color: colors.textPrimary }]}
            >
              {title}
            </Text>
          </View>

          {children}

          <TouchableOpacity
            accessibilityRole="button"
            onPress={onClose}
            style={[styles.cancel, { borderColor: colors.border }]}
          >
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '85%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: layout.spacing.lg,
    paddingTop: layout.spacing.sm + 4,
    gap: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontFamily: layout.font.displaySemiBold,
  },
  cancel: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  cancelText: {
    fontSize: 15,
    fontFamily: layout.font.bodyMedium,
  },
});
