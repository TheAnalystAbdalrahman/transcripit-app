import {
  View,
  Text,
  TouchableOpacity,
  Share,
  InteractionManager,
  StyleSheet,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { FlashListRef } from '@shopify/flash-list';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated from 'react-native-reanimated';
import { ArrowLeft, Copy, Share2 } from 'lucide-react-native';
import * as ExpoClipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@src/theme/ThemeContext';
import { layout } from '@src/theme';
import { useAnimatedScreenBackground } from '@src/theme/useAnimatedThemeColors';
import { useTranscript } from '@src/hooks/useTranscript';
import { useVideoSync } from '@/hooks/useVideoSync';
import { useHistoryStore } from '@/stores/useHistoryStore';
import { VideoPlayer } from '@/components/VideoPlayer';
import { SearchBar } from '@/components/SearchBar';
import { LanguageSelector } from '@/components/LanguageSelector';
import { LoadingSkeleton } from '@/components/LoadingSkeleton';
import { VideoMetadataSkeleton } from '@/components/VideoMetadataSkeleton';
import { TranscriptView } from '@src/components/ui/TranscriptView';
import { buildYouTubeUrl } from '@src/utils/youtube';
import type { TranscriptSegment as TranscriptSegmentType } from '@/types';
import { useSettingsStore } from '@/stores/useSettingsStore';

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
    clearError,
  } = useTranscript();

  const [searchQuery, setSearchQuery] = useState('');

  const { activeSegmentIndex, setCurrentTime, handleSegmentPress, playerRef } =
    useVideoSync(transcript?.segments || [], transcript?.videoId);

  const flashListRef = useRef<FlashListRef<TranscriptSegmentType>>(null);

  // Fetch when URL changes only; language switches use handleLanguageChange + revert on error
  useEffect(() => {
    if (!url) return;
    void fetchTranscript(url, selectedLanguage).catch(() => {
      /* error state handled in useTranscript */
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- language changes use handleLanguageChange
  }, [url, fetchTranscript]);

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
    if (!transcript?.segments) return [];
    if (!searchQuery.trim()) return transcript.segments;
    return transcript.segments.filter((segment) =>
      segment.text.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [transcript?.segments, searchQuery]);

  const scrollToListIndex = useMemo(() => {
    if (!transcript || activeSegmentIndex < 0) return -1;
    const active = transcript.segments[activeSegmentIndex];
    if (!active) return -1;
    if (!searchQuery.trim()) return activeSegmentIndex;
    return filteredSegments.findIndex(
      (s) => s.start === active.start && s.text === active.text
    );
  }, [transcript, activeSegmentIndex, filteredSegments, searchQuery]);

  useEffect(() => {
    if (scrollToListIndex < 0 || !flashListRef.current) return;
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
  }, [scrollToListIndex]);

  const handleCopyAll = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (transcript) {
      const text = transcript.segments.map((s) => s.text).join('\n');
      await ExpoClipboard.setStringAsync(text);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const handleShare = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (transcript) {
      const text = transcript.segments.map((s) => s.text).join('\n');
      await Share.share({
        message: `${transcript.title}\n\n${text}`,
      });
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
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.back();
          }}
          style={styles.back}
        >
          <ArrowLeft size={ICON + 2} color={colors.accent} strokeWidth={STROKE} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.textPrimary }]} numberOfLines={1}>
          {transcript?.title || (loading ? '' : 'TranscripIt')}
        </Text>
      </View>

      {loading && !transcript ? (
        <View style={styles.flex}>
          <VideoMetadataSkeleton />
          <LoadingSkeleton />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={[styles.err, { color: colors.error }]}>{error}</Text>
          <TouchableOpacity
            onPress={() => {
              clearError();
              router.back();
            }}
            style={[styles.btn, { backgroundColor: colors.accent }]}
          >
            <Text style={[styles.btnText, { color: colors.textOnAccent }]}>Go Back</Text>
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
            <TouchableOpacity onPress={handleCopyAll} style={styles.actionBtn}>
              <Copy size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
              <Text style={[styles.actionLabel, { color: colors.textSecondary }]}>
                Copy
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleShare} style={styles.actionBtn}>
              <Share2 size={ICON} color={colors.textSecondary} strokeWidth={STROKE} />
              <Text style={[styles.actionLabel, { color: colors.textSecondary }]}>
                Share
              </Text>
            </TouchableOpacity>
            {languages.length > 0 && (
              <LanguageSelector
                languages={languages}
                selectedLanguage={selectedLanguage}
                onSelectLanguage={handleLanguageChange}
              />
            )}
          </View>
          <SearchBar onSearch={handleSearch} />
          <View style={styles.listWrap}>
            <TranscriptView
              segments={transcript.segments}
              activeIndex={activeSegmentIndex}
              onSegmentPress={handleSegmentPress}
              durationLabel={transcript.duration}
              listRef={flashListRef}
              searchQuery={searchQuery}
              filteredSegments={filteredSegments}
            />
          </View>
        </View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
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
  err: { textAlign: 'center', marginBottom: layout.spacing.md, fontFamily: layout.font.body },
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
  listWrap: { flex: 1 },
  sheet: { flex: 1 },
});
