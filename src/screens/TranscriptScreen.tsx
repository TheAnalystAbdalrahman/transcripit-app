import {
  View,
  Text,
  TouchableOpacity,
  Share,
  InteractionManager,
  StyleSheet,
  Modal,
  Alert,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FlashListRef } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import {
  ArrowLeft,
  Copy,
  Share2,
  Download,
  FileText,
  Subtitles,
  File,
  X,
  AlertCircle,
  LocateFixed,
} from 'lucide-react-native';
import * as ExpoClipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useAnimatedScreenBackground } from '@src/theme/useAnimatedThemeColors';
import { useTranscript } from '@src/hooks/useTranscript';
import { useTranslation } from '@src/hooks/useTranslation';
import { useVideoSync } from '@/hooks/useVideoSync';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { VideoPlayer } from '@/components/VideoPlayer';
import { SearchBar } from '@/components/SearchBar';
import { LanguageSelector } from '@/components/LanguageSelector';
import { TranslateButton } from '@/components/TranslateButton';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { VideoMetadataSkeleton } from '@/components/VideoMetadataSkeleton';
import { TranscriptView } from '@src/components/ui/TranscriptView';
import { OfflineBanner } from '@src/components/ui/OfflineBanner';
import { Toast, useToast } from '@src/components/ui/Toast';
import { useAnnounce } from '@src/hooks/useAnnounce';
import { buildYouTubeUrl } from '@src/utils/youtube';
import { exportAsTxt, exportAsSrt, exportAsPdf } from '@src/utils/export';
import type { TranscriptSegment as TranscriptSegmentType, VideoTranscript } from '@/types';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { TRANSLATION_LANGUAGES } from '@/constants/config';

const ICON = 22;
const STROKE = 1.8;

export function TranscriptScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { url } = useLocalSearchParams<{ url: string }>();
  const { colors } = useTheme();
  const animatedBg = useAnimatedScreenBackground();

  const storeDefaultLang = useSettingsStore((s) => s.defaultLanguage);
  const [selectedLanguage, setSelectedLanguage] = useState(storeDefaultLang);

  useEffect(() => {
    setSelectedLanguage(storeDefaultLang);
  }, [storeDefaultLang]);

  const addToHistory = useHistoryStore((state) => state.addToHistory);

  const {
    transcript,
    languages,
    loading,
    error,
    fetchTranscript,
    fetchLanguages,
    clearError,
  } = useTranscript();

  const {
    isTranslating,
    isTranslated,
    translatedSegments,
    translationError,
    targetLanguage,
    translate,
    showOriginal,
    clearError: clearTranslationError,
    resetTranslation,
  } = useTranslation();

  // Errors appear in place without moving focus; read them out.
  useAnnounce(error);
  useAnnounce(translationError);
  const toast = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const displaySegments = useMemo((): TranscriptSegmentType[] => {
    if (!transcript) return [];
    if (isTranslated && translatedSegments.length > 0) return translatedSegments;
    return transcript.segments;
  }, [transcript, isTranslated, translatedSegments]);

  const targetLangDisplayName = useMemo(() => {
    if (!targetLanguage) return '';
    return (
      TRANSLATION_LANGUAGES.find((l) => l.code === targetLanguage)?.name ?? targetLanguage
    );
  }, [targetLanguage]);

  const { activeSegmentIndex, setCurrentTime, handleSegmentPress, playerRef } = useVideoSync(
    displaySegments,
    transcript?.videoId
  );

  const flashListRef = useRef<FlashListRef<TranscriptSegmentType>>(null);

  useEffect(() => {
    resetTranslation();
  }, [transcript?.videoId, selectedLanguage, resetTranslation]);

  // Fetch when URL changes only; language switches use handleLanguageChange + revert on error
  useEffect(() => {
    if (!url) return;
    void fetchTranscript(url, selectedLanguage).catch(() => {
      /* error state handled in useTranscript */
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- language changes use handleLanguageChange
  }, [url, fetchTranscript]);

  // The track that loaded is the source of truth. After a fallback to the
  // video's default track it differs from what was asked for, and the picker
  // and translation must follow it, not the request.
  const sourceLanguage = transcript?.language || selectedLanguage;
  useEffect(() => {
    const loaded = transcript?.language;
    if (loaded && languages.some((l) => l.code === loaded)) {
      setSelectedLanguage(loaded);
    }
  }, [transcript?.language, languages]);

  // Populate the language picker with the tracks this video actually has, once
  // the transcript has resolved a video id. Runs per video, not per language.
  useEffect(() => {
    if (!transcript?.videoId) return;
    void fetchLanguages(transcript.videoId);
  }, [transcript?.videoId, fetchLanguages]);

  useEffect(() => {
    if (transcript) {
      addToHistory({
        videoId: transcript.videoId,
        title: transcript.title,
        thumbnail: transcript.thumbnail,
        duration: transcript.duration,
        url: buildYouTubeUrl(transcript.videoId),
      });
    }
  }, [transcript, addToHistory]);

  const filteredSegments = useMemo(() => {
    if (!displaySegments.length) return [];
    if (!searchQuery.trim()) return displaySegments;
    return displaySegments.filter((segment) =>
      segment.text.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [displaySegments, searchQuery]);

  const scrollToListIndex = useMemo(() => {
    if (!transcript || activeSegmentIndex < 0) return -1;
    const active = displaySegments[activeSegmentIndex];
    if (!active) return -1;
    if (!searchQuery.trim()) return activeSegmentIndex;
    // Same objects as displaySegments, so identity is exact (repeated lines too).
    return filteredSegments.indexOf(active);
  }, [transcript, activeSegmentIndex, filteredSegments, searchQuery, displaySegments]);

  // Following the active line stops while the reader scrolls by hand, so
  // playback doesn't yank them back mid-read; the pill or a line tap resumes it.
  const [following, setFollowing] = useState(true);
  const pauseFollowing = useCallback(() => setFollowing(false), []);
  const resumeFollowing = useCallback(() => setFollowing(true), []);

  useEffect(() => {
    setFollowing(true);
  }, [transcript?.videoId]);

  const handleLinePress = useCallback(
    (start: number) => {
      setFollowing(true);
      handleSegmentPress(start);
    },
    [handleSegmentPress]
  );

  useEffect(() => {
    if (!following || scrollToListIndex < 0 || !flashListRef.current) return;
    const task = InteractionManager.runAfterInteractions(() => {
      requestAnimationFrame(() => {
        try {
          flashListRef.current?.scrollToIndex({
            index: scrollToListIndex,
            animated: true,
            viewPosition: 0.45,
          });
        } catch {
          /* empty */
        }
      });
    });
    return () => task.cancel();
  }, [following, scrollToListIndex]);

  const handleCopyAll = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (transcript && displaySegments.length) {
      const text = displaySegments.map((s) => s.text).join('\n');
      await ExpoClipboard.setStringAsync(text);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.show('Transcript copied');
    }
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (transcript && displaySegments.length) {
      const text = displaySegments.map((s) => s.text).join('\n');
      await Share.share({
        message: `${transcript.title}\n\n${text}`,
      });
    }
  };

  const handleExport = async (format: 'txt' | 'srt' | 'pdf') => {
    if (!transcript) return;
    const payload: VideoTranscript = {
      ...transcript,
      segments: displaySegments,
      language:
        isTranslated && targetLanguage ? targetLanguage : transcript.language,
    };
    setExporting(true);
    setExportMenuOpen(false);
    try {
      if (format === 'txt') await exportAsTxt(payload);
      if (format === 'srt') await exportAsSrt(payload);
      if (format === 'pdf') await exportAsPdf(payload);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not export transcript';
      Alert.alert('Export Failed', message);
    } finally {
      setExporting(false);
    }
  };

  const handleLanguageChange = (code: string) => {
    const prevLanguage = selectedLanguage;
    setSelectedLanguage(code);

    if (url) {
      fetchTranscript(url, code).catch(() => {
        setSelectedLanguage(prevLanguage);
      });
    }
  };

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  return (
    <Animated.View
      style={[
        styles.root,
        animatedBg,
        { paddingTop: insets.top },
      ]}
    >
      <View
        style={[
          styles.topBar,
          {
            borderBottomColor: colors.border,
            borderBottomWidth: StyleSheet.hairlineWidth,
          },
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={styles.back}
        >
          <ArrowLeft size={ICON + 2} color={colors.accent} strokeWidth={STROKE} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {transcript?.title || (loading ? 'Loading transcript…' : 'TranscripIt')}
        </Text>
      </View>

      {loading && !transcript ? (
        <View style={styles.flex}>
          <VideoMetadataSkeleton />
          <LoadingSkeleton />
        </View>
      ) : error ? (
        <View style={styles.center} accessibilityLiveRegion="polite">
          <AlertCircle size={40} color={colors.textMuted} strokeWidth={1.8} />
          <Text
            accessibilityRole="header"
            style={[styles.errTitle, { color: colors.textPrimary }]}
          >
            Couldn&apos;t load this transcript
          </Text>
          <Text style={[styles.err, { color: colors.textSecondary }]}>{error}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              clearError();
              if (url) {
                void fetchTranscript(url, selectedLanguage).catch(() => {
                  /* error state handled in useTranscript */
                });
              }
            }}
            style={[styles.btn, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.btnText, { color: colors.textOnAccent }]}>Try again</Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              clearError();
              router.back();
            }}
            style={styles.btnSecondary}
          >
            <Text style={[styles.btnText, { color: colors.textSecondary }]}>Go back</Text>
          </TouchableOpacity>
        </View>
      ) : transcript ? (
        <View style={styles.sheet}>
          <VideoPlayer
            videoId={transcript.videoId}
            onTimeUpdate={setCurrentTime}
            playerRef={playerRef}
          />
          <View
            style={[
              styles.actions,
              {
                backgroundColor: colors.surfaceElevated,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Copy transcript"
              onPress={handleCopyAll}
              style={styles.actionBtn}
            >
              <Copy size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
              <Text style={[styles.actionLabel, { color: colors.textSecondary }]}>
                Copy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Share transcript"
              onPress={handleShare}
              style={styles.actionBtn}
            >
              <Share2 size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
              <Text style={[styles.actionLabel, { color: colors.textSecondary }]}>
                Share
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Export transcript"
              accessibilityState={{ disabled: exporting, busy: exporting }}
              onPress={() => setExportMenuOpen(true)}
              style={styles.actionBtn}
              disabled={exporting}
            >
              {exporting ? (
                <ActivityIndicator size="small" color={colors.textSecondary} />
              ) : (
                <Download size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
              )}
              <Text style={[styles.actionLabel, { color: colors.textSecondary }]}>
                Export
              </Text>
            </TouchableOpacity>
            <TranslateButton
              sourceLang={sourceLanguage}
              segments={transcript.segments}
              isTranslating={isTranslating}
              isTranslated={isTranslated}
              targetLanguage={targetLanguage}
              onTranslate={(code) =>
                translate(
                  transcript.videoId,
                  transcript.segments,
                  sourceLanguage,
                  code
                )
              }
              onShowOriginal={showOriginal}
            />
            {languages.length > 0 && (
              <LanguageSelector
                languages={languages}
                selectedLanguage={selectedLanguage}
                onSelectLanguage={handleLanguageChange}
              />
            )}
          </View>
          <View style={styles.offlineSlot}>
            <OfflineBanner />
          </View>
          {translationError ? (
            <View
              style={[
                styles.translationErrorBanner,
                {
                  backgroundColor: colors.errorSoft,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <AlertCircle size={16} color={colors.error} strokeWidth={2} />
              <Text
                style={[
                  styles.translationErrorText,
                  { color: colors.error, fontFamily: layout.font.body },
                ]}
              >
                {translationError}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => clearTranslationError()}
                hitSlop={12}
                accessibilityLabel="Dismiss translation error"
              >
                <X size={18} color={colors.textSecondary} strokeWidth={2} />
              </Pressable>
            </View>
          ) : null}
          {isTranslated && targetLangDisplayName ? (
            <View
              style={[
                styles.translationBadge,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.translationBadgeText,
                  { color: colors.textSecondary, fontFamily: layout.font.body },
                ]}
              >
                Translated to {targetLangDisplayName}
              </Text>
              <Text style={[styles.translationBadgeSep, { color: colors.textMuted }]}> · </Text>
              <TouchableOpacity
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  showOriginal();
                }}
                accessibilityRole="button"
                accessibilityLabel="Show original transcript"
                // 44 pt tall hit area around the 13 pt link.
                hitSlop={{ top: 14, bottom: 14, left: 8, right: 12 }}
              >
                <Text
                  style={[
                    styles.translationBadgeLink,
                    { color: colors.accent, fontFamily: layout.font.bodySemiBold },
                  ]}
                >
                  Show Original
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <SearchBar
            onSearch={handleSearch}
            resultCount={searchQuery.trim() ? filteredSegments.length : null}
          />
          <View style={styles.listWrap}>
            <TranscriptView
              segments={displaySegments}
              activeIndex={activeSegmentIndex}
              onSegmentPress={handleLinePress}
              durationLabel={transcript.duration}
              listRef={flashListRef}
              searchQuery={searchQuery}
              filteredSegments={filteredSegments}
              onUserScroll={pauseFollowing}
            />
            {!following && scrollToListIndex >= 0 ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Back to current line"
                accessibilityHint="Scrolls to the line being spoken and keeps following playback"
                onPress={resumeFollowing}
                style={[styles.followPill, { backgroundColor: colors.accent }]}
              >
                <LocateFixed size={16} color={colors.textOnAccent} strokeWidth={2.2} />
                <Text
                  style={[
                    styles.followPillText,
                    { color: colors.textOnAccent, fontFamily: layout.font.bodySemiBold },
                  ]}
                >
                  Back to current line
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      ) : null}

      <View
        style={[styles.miniPlayerDock, { paddingBottom: insets.bottom }]}
        pointerEvents="box-none"
      >
      </View>

      <Modal
        visible={exportMenuOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setExportMenuOpen(false)}
      >
        <TouchableOpacity
          // Not a screen-reader target: it wraps the sheet, and an accessible
          // parent would hide every option inside it. Cancel / back close it.
          accessible={false}
          activeOpacity={1}
          onPress={() => setExportMenuOpen(false)}
          style={styles.exportBackdrop}
        >
          <TouchableOpacity
            accessible={false}
            accessibilityViewIsModal
            activeOpacity={1}
            onPress={() => {}}
            style={[
              styles.exportSheet,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
          >
            <View style={[styles.exportHandle, { backgroundColor: colors.border }]} />

            <Text style={[styles.exportTitle, { color: colors.textPrimary }]}>
              Export Transcript
            </Text>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void handleExport('txt')}
              style={[
                styles.exportOption,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.exportIconWrap, { backgroundColor: colors.accentSoft }]}>
                <FileText size={20} color={colors.accent} strokeWidth={1.8} />
              </View>
              <View style={styles.exportOptionText}>
                <Text style={[styles.exportOptionTitle, { color: colors.textPrimary }]}>
                  Plain Text (.txt)
                </Text>
                <Text style={[styles.exportOptionSub, { color: colors.textSecondary }]}>
                  Simple text with timestamps
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void handleExport('srt')}
              style={[
                styles.exportOption,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.exportIconWrap, { backgroundColor: colors.timestampBg }]}>
                <Subtitles size={20} color={colors.timestamp} strokeWidth={1.8} />
              </View>
              <View style={styles.exportOptionText}>
                <Text style={[styles.exportOptionTitle, { color: colors.textPrimary }]}>
                  Subtitle File (.srt)
                </Text>
                <Text style={[styles.exportOptionSub, { color: colors.textSecondary }]}>
                  Compatible with video players
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => void handleExport('pdf')}
              style={[
                styles.exportOption,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={[styles.exportIconWrap, { backgroundColor: colors.successSoft }]}>
                <File size={20} color={colors.success} strokeWidth={1.8} />
              </View>
              <View style={styles.exportOptionText}>
                <Text style={[styles.exportOptionTitle, { color: colors.textPrimary }]}>
                  PDF Document (.pdf)
                </Text>
                <Text style={[styles.exportOptionSub, { color: colors.textSecondary }]}>
                  Formatted, shareable document
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setExportMenuOpen(false)}
              style={[styles.exportCancel, { borderColor: colors.border }]}
            >
              <Text style={[styles.exportCancelText, { color: colors.textSecondary }]}>
                Cancel
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Toast message={toast.message} bottomOffset={insets.bottom} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  miniPlayerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
  },
  flex: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: layout.spacing.md,
    paddingBottom: layout.spacing.sm,
  },
  back: { padding: layout.spacing.sm, marginLeft: -layout.spacing.sm },
  title: {
    flex: 1,
    marginLeft: layout.spacing.sm,
    fontSize: 18,
    fontFamily: layout.font.displaySemiBold,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: layout.spacing.lg,
  },
  errTitle: {
    marginTop: layout.spacing.md,
    fontSize: 17,
    textAlign: 'center',
    fontFamily: layout.font.displaySemiBold,
  },
  err: {
    marginTop: layout.spacing.sm,
    marginBottom: layout.spacing.lg,
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    fontFamily: layout.font.body,
  },
  btnSecondary: {
    marginTop: layout.spacing.sm,
    paddingHorizontal: layout.spacing.lg,
    paddingVertical: layout.spacing.sm,
  },
  btn: {
    paddingHorizontal: layout.spacing.lg,
    paddingVertical: layout.spacing.sm,
    borderRadius: layout.radius.md,
  },
  btnText: { fontFamily: layout.font.displaySemiBold },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 4,
    paddingHorizontal: layout.spacing.md,
    paddingVertical: layout.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: layout.spacing.sm,
  },
  actionLabel: { fontSize: 14, fontFamily: layout.font.body },
  // Horizontal inset only; OfflineBanner carries its own bottom margin and
  // renders nothing when online, so this collapses to zero height.
  offlineSlot: {
    paddingHorizontal: layout.spacing.md,
  },
  followPill: {
    position: 'absolute',
    bottom: layout.spacing.md,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.xs + 2,
    minHeight: 44,
    paddingHorizontal: layout.spacing.md,
    borderRadius: layout.radius.full,
  },
  followPillText: {
    fontSize: 14,
  },
  translationErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: layout.spacing.md,
    paddingVertical: layout.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  translationErrorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  translationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingHorizontal: layout.spacing.md,
    paddingVertical: layout.spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  translationBadgeText: {
    fontSize: 13,
  },
  translationBadgeSep: {
    fontSize: 13,
  },
  translationBadgeLink: {
    fontSize: 13,
  },
  listWrap: { flex: 1 },
  sheet: { flex: 1 },
  exportBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  exportSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  exportHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 8,
  },
  exportTitle: {
    fontSize: 18,
    fontFamily: layout.font.displaySemiBold,
    marginBottom: 8,
  },
  exportOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  exportIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionText: {
    flex: 1,
    gap: 2,
  },
  exportOptionTitle: {
    fontSize: 15,
    fontFamily: layout.font.bodySemiBold,
  },
  exportOptionSub: {
    fontSize: 12,
    fontFamily: layout.font.body,
  },
  exportCancel: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 4,
  },
  exportCancelText: {
    fontSize: 15,
    fontFamily: layout.font.bodyMedium,
  },
});
