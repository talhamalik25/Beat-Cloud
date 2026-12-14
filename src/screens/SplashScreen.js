import { useEffect } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPLASH_ARTWORK } from '../data/authData';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];

/**
 * BeatCloud Splash Screen implementing the Stitch 1._splash_screen layout
 * using the supplied BeatCloud app icon artwork.
 */
export function SplashScreen({ onFinish }) {
  const { colors, radius, spacing, typography } = useTheme();

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, 1400);
    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <SafeAreaView
      edges={ALL_EDGES}
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingHorizontal: spacing.xl,
          paddingVertical: 48,
        },
      ]}
    >
      <View style={styles.topSpacer} />

      <Pressable
        onPress={onFinish}
        accessibilityRole="button"
        accessibilityLabel="Continue to BeatCloud"
        style={[styles.centerContent, { gap: spacing.xl }]}
      >
        <Image
          source={SPLASH_ARTWORK}
          style={styles.logoImage}
          resizeMode="contain"
          accessibilityLabel="BeatCloud"
        />
      </Pressable>

      <View style={[styles.footer, { gap: spacing.md }]}>
        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: colors.elevatedSurface,
              borderRadius: radius.full,
            },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.primaryOrange,
                borderRadius: radius.full,
              },
            ]}
          />
        </View>
        <Text style={typography.monoSm}>HI-RES AUDIO ENGINE</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topSpacer: {
    height: 24,
  },
  centerContent: {
    alignItems: 'center',
  },
  logoImage: {
    width: 300,
    height: 225,
  },
  brandText: {
    alignItems: 'center',
  },
  brandName: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  tagline: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  footer: {
    width: '100%',
    maxWidth: 320,
    alignItems: 'center',
  },
  progressTrack: {
    width: 128,
    height: 4,
    overflow: 'hidden',
  },
  progressFill: {
    width: '66%',
    height: '100%',
  },
});
