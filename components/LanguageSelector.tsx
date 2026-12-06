import {
  TouchableOpacity,
  Text,
  View,
  Modal,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Language } from '@/types';
import { useTheme } from '@src/theme/ThemeContext';
import { ChevronDown, Globe, AlertCircle } from 'lucide-react-native';
import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { layout } from '@src/theme';

interface LanguageSelectorProps {
  languages: Language[];
  selectedLanguage: string;
  onSelectLanguage: (code: string) => void;
}

export function LanguageSelector({
  languages,
  selectedLanguage,
  onSelectLanguage,
}: LanguageSelectorProps) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [unavailableMsg, setUnavailableMsg] = useState('');

  const selectedLang = languages.find((l) => l.code === selectedLanguage);

  const handleSelect = (code: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsOpen(false);
    setUnavailableMsg('');

    if (code === selectedLanguage) return;

    onSelectLanguage(code);
  };

  return (
    <>
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={`Caption language, ${selectedLang?.name ?? selectedLanguage}`}
        accessibilityHint="Choose another caption track"
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setIsOpen(true);
        }}
        style={[
          styles.trigger,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
          },
        ]}
      >
        <Globe size={14} color={colors.textSecondary} strokeWidth={2} />
        <Text
          style={[styles.triggerText, { color: colors.textPrimary, fontFamily: layout.font.bodyMedium }]}
        >
          {selectedLang?.name || 'Language'}
        </Text>
        <ChevronDown size={14} color={colors.textSecondary} strokeWidth={2} />
      </TouchableOpacity>

      <Modal
        visible={isOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsOpen(false)}
        statusBarTranslucent
      >
        <TouchableOpacity
          // Not a screen-reader target: it wraps the sheet, and an accessible
          // parent would hide every option inside it. Cancel / back close it.
          accessible={false}
          activeOpacity={1}
          onPress={() => setIsOpen(false)}
          style={[styles.backdrop, { backgroundColor: colors.overlay }]}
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
            <View style={styles.sheetHeader}>
              <Globe size={18} color={colors.accent} strokeWidth={2} />
              <Text
                style={[
                  styles.sheetTitle,
                  { color: colors.textPrimary, fontFamily: layout.font.displaySemiBold },
                ]}
              >
                Select Language
              </Text>
            </View>

            {unavailableMsg ? (
              <View
                style={[styles.warning, { backgroundColor: colors.accentSoft }]}
              >
                <AlertCircle size={14} color={colors.accent} strokeWidth={2} />
                <Text
                  style={[
                    styles.warningText,
                    { color: colors.accent, fontFamily: layout.font.body },
                  ]}
                >
                  {unavailableMsg}
                </Text>
              </View>
            ) : null}

            <FlatList
              data={languages}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const isSelected = item.code === selectedLanguage;
                return (
                  <TouchableOpacity
                    accessibilityRole="radio"
                    accessibilityLabel={item.name}
                    accessibilityState={{ checked: isSelected, selected: isSelected }}
                    onPress={() => handleSelect(item.code)}
                    style={[
                      styles.langRow,
                      {
                        backgroundColor: isSelected
                          ? colors.accent
                          : colors.surface,
                        borderColor: isSelected
                          ? colors.accent
                          : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.langText,
                        {
                          color: isSelected
                            ? colors.textOnAccent
                            : colors.textPrimary,
                          fontFamily: isSelected
                            ? layout.font.displaySemiBold
                            : layout.font.body,
                        },
                      ]}
                    >
                      {item.name}
                    </Text>
                    {isSelected ? (
                      <View
                        style={[
                          styles.activeDot,
                          { backgroundColor: colors.textOnAccent, opacity: 0.85 },
                        ]}
                      />
                    ) : null}
                  </TouchableOpacity>
                );
              }}
            />

            {/* These are the tracks this video actually has, fetched per video.
                The old note promised a fallback to English, which was really
                describing the bug where the selected language was ignored. */}
            <Text style={[styles.note, { color: colors.textMuted, fontFamily: layout.font.body }]}>
              Caption tracks available for this video.
            </Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    // 44 pt hit area (Apple HIG / WCAG 2.5.8 target size).
    minHeight: 44,
    borderRadius: 8,
    borderWidth: 1,
  },
  triggerText: {
    fontSize: 13,
  },
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 360,
    maxHeight: 480,
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 17,
  },
  warning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  warningText: {
    fontSize: 12,
    flex: 1,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
  },
  langText: {
    fontSize: 15,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  note: {
    fontSize: 11,
    textAlign: 'center',
    marginTop: 12,
    lineHeight: 16,
  },
});
