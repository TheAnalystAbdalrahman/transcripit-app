import React, { useEffect, useState } from 'react';
import {
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { Captions } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { layout } from '@src/theme';
import { useTheme } from '@src/theme/ThemeContext';
import { useAnimatedScreenBackground } from '@src/theme/useAnimatedThemeColors';
import { Input } from '@src/components/ui/Input';
import { Button } from '@src/components/ui/Button';
import { EmptyState } from '@src/components/ui/EmptyState';
import { OfflineBanner } from '@src/components/ui/OfflineBanner';
import { useNetworkStatus } from '@src/hooks/useNetworkStatus';
import { VideoCard } from '@src/components/ui/VideoCard';
import { Card } from '@src/components/ui/Card';
import { useClipboard } from '@src/hooks/useClipboard';
import { useHistory } from '@src/hooks/useHistory';
import { isValidYouTubeUrl } from '@src/utils/youtube';
import { useAnnounce } from '@src/hooks/useAnnounce';
import * as Haptics from 'expo-haptics';

const ICON_HEADER = 28;
const STROKE = 1.8;

export function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const animatedBg = useAnimatedScreenBackground();
  const { paste } = useClipboard();
  const { history, isLoaded, loadHistory, removeFromHistory } = useHistory();
  const { isOffline } = useNetworkStatus();

  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useAnnounce(error);
  const shakeX = useSharedValue(0);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const runShake = () => {
    shakeX.value = withSequence(
      withTiming(-8, { duration: 40 }),
      withTiming(8, { duration: 40 }),
      withTiming(-6, { duration: 40 }),
      withTiming(6, { duration: 40 }),
      withTiming(0, { duration: 40 })
    );
  };

  const handlePaste = async () => {
    const text = await paste();
    setUrl(text);
    setError('');
  };

  const handleGetTranscript = () => {
    Keyboard.dismiss();
    if (!url.trim()) {
      setError('Please enter a YouTube URL');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      runShake();
      return;
    }
    if (!isValidYouTubeUrl(url)) {
      setError('That isn’t a valid YouTube URL');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      runShake();
      return;
    }
    if (isOffline) {
      setError('No connection. Connect to the internet and try again.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      runShake();
      return;
    }
    setError('');
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    // Navigate straight away. This used to run a 350ms spinner then a 220ms
    // success tick before moving on, neither backed by a network call — so a
    // video with no captions showed a success checkmark and only then failed on
    // the next screen. The transcript screen owns the real loading state.
    router.push({ pathname: '/transcript', params: { url } });
  };

  return (
    <Animated.View
      style={[
        styles.root,
        animatedBg,
        { paddingTop: insets.top + 12, paddingHorizontal: layout.spacing.md },
      ]}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View entering={FadeInUp.delay(0).springify()} style={styles.headerRow}>
          <Captions size={ICON_HEADER} color={colors.accent} strokeWidth={STROKE} />
          <Text style={[styles.appName, { color: colors.textPrimary }]}>
            TranscripIt
          </Text>
        </Animated.View>
        <Animated.View entering={FadeInUp.delay(160).springify()}>
          <LinearGradient
            colors={['transparent', colors.accentSoft, 'transparent']}
            style={styles.glow}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
          />
        </Animated.View>

        <OfflineBanner />

        <Animated.View entering={FadeInUp.delay(240).springify()} style={styles.inputBlock}>
          <Animated.View style={shakeStyle}>
            <Input
              placeholder="Paste YouTube URL"
              value={url}
              onChangeText={(t) => {
                setUrl(t);
                setError('');
              }}
              onPastePress={handlePaste}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </Animated.View>
          {error ? (
            <Text style={[styles.err, { color: colors.error }]}>{error}</Text>
          ) : null}
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(320).springify()} style={styles.cta}>
          <Button label="Get Transcript" state="idle" onPress={handleGetTranscript} />
        </Animated.View>

        <Text style={[styles.section, { color: colors.textMuted }]}>Recent</Text>

        {!isLoaded ? (
          <ActivityIndicator color={colors.accent} style={{ marginTop: 24 }} />
        ) : history.length === 0 ? (
          <EmptyState
            title="No recent videos yet"
            subtitle="Paste a URL above"
            delay={400}
          />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            {history.map((item, index) => (
              <VideoCard
                key={item.videoId}
                item={item}
                index={index}
                embedded
                isLast={index === history.length - 1}
                onPress={() =>
                  router.push({ pathname: '/transcript', params: { url: item.url } })
                }
                onDelete={() => removeFromHistory(item.videoId)}
              />
            ))}
          </Card>
        )}
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: layout.spacing.sm,
  },
  appName: {
    fontSize: 22,
    fontFamily: layout.font.displayBold,
  },
  glow: {
    marginTop: layout.spacing.lg,
    height: 120,
    borderRadius: layout.radius.lg,
    opacity: 0.08,
  },
  inputBlock: {
    marginTop: -100,
    marginBottom: layout.spacing.md,
  },
  err: {
    marginTop: layout.spacing.sm,
    fontSize: 13,
    fontFamily: layout.font.body,
  },
  cta: {
    marginBottom: layout.spacing.xl,
  },
  section: {
    fontSize: 11,
    letterSpacing: 2,
    textTransform: 'uppercase',
    fontFamily: layout.font.bodyMedium,
    marginBottom: layout.spacing.sm,
  },
});
