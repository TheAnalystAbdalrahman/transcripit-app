import {
  TouchableOpacity,
  Text,
  View,
  Modal,
  FlatList,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useMemo, useState } from 'react';
import { Languages, Undo2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useTranslateLanguages } from '@src/hooks/useTranslateLanguages';
import type { TranscriptSegment } from '@/types';

const ICON = 22;
const STROKE = 1.8;
const QUICK_PICK_CODES = ['ar', 'fr', 'es'] as const;

interface TranslateButtonProps {
  sourceLang: string;
  segments: TranscriptSegment[];
  isTranslating: boolean;
  isTranslated: boolean;
  targetLanguage: string | null;
  onTranslate: (targetLang: string) => void | Promise<void>;
  onShowOriginal: () => void;
}

export function TranslateButton({
  sourceLang,
  segments,
  isTranslating,
  isTranslated,
  targetLanguage,
  onTranslate,
  onShowOriginal,
}: TranslateButtonProps) {
  const { colors } = useTheme();
  const [sheetOpen, setSheetOpen] = useState(false);

  // Sourced from the API, which reports what the deployed translation instance
  // has actually loaded, rather than a bundled list that can offer languages the
  // service will reject. Already excludes sourceLang.
  const availableLanguages = useTranslateLanguages(sourceLang).languages;

  const quickPicks = useMemo(
    () =>
      QUICK_PICK_CODES.map((code) =>
        availableLanguages.find((l) => l.code === code)
      ).filter(Boolean) as { readonly code: string; readonly name: string }[],
    [availableLanguages]
  );

  const handleOpenSheet = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSheetOpen(true);
  };

  const handleSelect = (code: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSheetOpen(false);
    void onTranslate(code);
  };

  const handleBarPress = () => {
    if (isTranslating) return;
    if (isTranslated) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      onShowOriginal();
      return;
    }
    handleOpenSheet();
  };

  return (
    <>
      <TouchableOpacity
        onPress={handleBarPress}
        style={styles.actionBtn}
        disabled={isTranslating || segments.length === 0}
        accessibilityRole="button"
        accessibilityLabel={isTranslated ? 'Show original transcript' : 'Translate transcript'}
      >
        {isTranslating ? (
          <ActivityIndicator size="small" color={colors.textSecondary} />
        ) : isTranslated ? (
          <Undo2 size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
        ) : (
          <Languages size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
        )}
        <Text
          style={[styles.actionLabel, { color: colors.textSecondary }]}
          numberOfLines={1}
        >
          {isTranslated ? 'Show Original' : 'Translate'}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={sheetOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSheetOpen(false)}
      >
        <TouchableOpacity
          // Not a screen-reader target: it wraps the sheet, and an accessible
          // parent would hide every option inside it. Cancel / back close it.
          accessible={false}
          activeOpacity={1}
          onPress={() => setSheetOpen(false)}
          style={[styles.sheetBackdrop, { backgroundColor: colors.overlay }]}
        >
          <TouchableOpacity
            accessible={false}
            accessibilityViewIsModal
            activeOpacity={1}
            onPress={() => {}}
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
            ]}
          >
            <View style={[styles.sheetHandle, { backgroundColor: colors.border }]} />

            <Text
              style={[
                styles.sheetTitle,
                { color: colors.textPrimary, fontFamily: layout.font.displaySemiBold },
              ]}
            >
              Translate to
            </Text>

            {quickPicks.length > 0 ? (
              <View style={styles.quickRow}>
                {quickPicks.map((lang) => (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Translate to ${lang.name}`}
                    key={lang.code}
                    onPress={() => handleSelect(lang.code)}
                    style={[
                      styles.quickChip,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.quickChipText,
                        { color: colors.textPrimary, fontFamily: layout.font.bodyMedium },
                      ]}
                    >
                      {lang.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            ) : null}

            <FlatList
              data={availableLanguages}
              keyExtractor={(item) => item.code}
              style={styles.langList}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Translate to ${item.name}`}
                  onPress={() => handleSelect(item.code)}
                  style={[
                    styles.langRow,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.langText,
                      { color: colors.textPrimary, fontFamily: layout.font.body },
                    ]}
                  >
                    {item.name}
                  </Text>
                  {targetLanguage === item.code && isTranslated ? (
                    <View
                      style={[styles.activeDot, { backgroundColor: colors.accent }]}
                    />
                  ) : null}
                </TouchableOpacity>
              )}
            />

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setSheetOpen(false)}
              style={[styles.sheetCancel, { borderColor: colors.border }]}
            >
              <Text
                style={[
                  styles.sheetCancelText,
                  { color: colors.textSecondary, fontFamily: layout.font.bodyMedium },
                ]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: layout.spacing.sm,
  },
  actionLabel: { fontSize: 14, fontFamily: layout.font.body },
  sheetBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 24,
    paddingBottom: 40,
    maxHeight: '78%',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  sheetTitle: {
    fontSize: 18,
    marginBottom: 12,
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  quickChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 14,
  },
  langList: {
    maxHeight: 320,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  langText: {
    fontSize: 15,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sheetCancel: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  sheetCancelText: {
    fontSize: 15,
  },
});
