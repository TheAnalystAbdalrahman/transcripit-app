import {
  TouchableOpacity,
  Text,
  View,
  FlatList,
  StyleSheet,
} from 'react-native';
import { Language } from '@/types';
import { useTheme } from '@src/theme/ThemeContext';
import { ChevronDown, Globe } from 'lucide-react-native';
import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { layout } from '@src/theme';
import { BottomSheet } from '@src/components/ui/BottomSheet';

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

  const selectedLang = languages.find((l) => l.code === selectedLanguage);

  const handleSelect = (code: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsOpen(false);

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

      <BottomSheet
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title="Select Language"
        icon={<Globe size={18} color={colors.accent} strokeWidth={2} />}
      >
        <FlatList
          data={languages}
          keyExtractor={(item) => item.code}
          style={styles.list}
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
      </BottomSheet>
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
  // Shrinks to fit the sheet on short screens instead of pushing Cancel off.
  list: {
    flexShrink: 1,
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
    lineHeight: 16,
  },
});
