import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BRAND_WORDMARK, ONBOARDING_SLIDES } from '../data/authData';
import { useTheme } from '../theme';

const ALL_EDGES = ['top', 'right', 'bottom', 'left'];

/**
 * BeatCloud 3-slide Onboarding Screen implementing the Stitch 2._onboarding layout.
 */
export function OnboardingScreen({ onComplete }) {
  const { colors, radius, spacing, typography } = useTheme();
  const [slideIndex, setSlideIndex] = useState(0);

  const slide = ONBOARDING_SLIDES[slideIndex];
  const isLastSlide = slideIndex === ONBOARDING_SLIDES.length - 1;

  const handleNext = () => {
    if (!isLastSlide) {
      setSlideIndex((prev) => prev + 1);
      return;
    }
    onComplete?.();
  };

  return (
    <SafeAreaView
      edges={ALL_EDGES}
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.xl,
        },
      ]}
    >
      {/* Top Bar with Skip */}
      <View style={[styles.topBar, { paddingTop: spacing.xs }]}>
        <View style={[styles.brandRow, { gap: spacing.sm }]}>
          <Image
            source={BRAND_WORDMARK}
            style={styles.brandLogo}
            resizeMode="contain"
            accessibilityLabel="BeatCloud"
          />
        </View>

        <Pressable
          onPress={onComplete}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Skip onboarding"
          style={({ pressed }) => [
            styles.skipBtn,
            { borderRadius: radius.full },
            pressed && styles.pressed,
          ]}
        >
          <Text style={[typography.button, { color: colors.secondaryText }]}>
            Skip
          </Text>
        </Pressable>
      </View>

      {/* Main Artwork & Slide Copy */}
      <View style={[styles.mainContent, { gap: spacing.xl }]}>
        <View
          style={[
            styles.artworkBox,
            {
              borderRadius: radius.xl,
              borderColor: colors.border,
              backgroundColor: colors.surface,
            },
          ]}
        >
          <Image
            source={slide.artworkUrl}
            style={styles.artworkImage}
            resizeMode="cover"
          />
        </View>

        <View style={[styles.copyBlock, { gap: spacing.md }]}>
          <Text style={[typography.headlineLgMobile, styles.centered]}>
            {slide.title}
          </Text>
          <Text style={[styles.bodyCopy, { color: colors.secondaryText }]}>
            {slide.body}
          </Text>
        </View>

        {/* 3-Slide Indicator Dots */}
        <View style={[styles.dotsRow, { gap: spacing.sm }]}>
          {ONBOARDING_SLIDES.map((item, idx) => {
            const active = idx === slideIndex;
            return (
              <Pressable
                key={item.id}
                onPress={() => setSlideIndex(idx)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`Slide ${idx + 1}`}
                style={[
                  styles.dot,
                  {
                    width: active ? 28 : 8,
                    borderRadius: radius.full,
                    backgroundColor: active
                      ? colors.primaryOrange
                      : colors.surfaceHigh,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Bottom CTA */}
      <View style={[styles.footer, { gap: spacing.md, paddingBottom: spacing.md }]}>
        <Pressable
          onPress={handleNext}
          accessibilityRole="button"
          accessibilityLabel={slide.cta}
          style={({ pressed }) => [
            styles.ctaButton,
            {
              backgroundColor: colors.primaryOrange,
              borderRadius: radius.full,
              gap: spacing.sm,
            },
            pressed && { backgroundColor: colors.secondaryOrange },
          ]}
        >
          <Text style={[typography.button, { color: colors.onPrimary }]}>
            {slide.cta}
          </Text>
          <MaterialIcons
            name="arrow-forward"
            size={20}
            color={colors.onPrimary}
          />
        </Pressable>

        <Text style={[typography.bodySm, styles.centered]}>
          Your Music. Your Mood. Your Cloud.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogo: {
    width: 112,
    height: 28,
  },
  skipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  mainContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkBox: {
    width: '100%',
    maxWidth: 320,
    aspectRatio: 1,
    borderWidth: 1,
    overflow: 'hidden',
  },
  artworkImage: {
    width: '100%',
    height: '100%',
  },
  copyBlock: {
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  centered: {
    textAlign: 'center',
  },
  bodyCopy: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    height: 8,
  },
  footer: {
    width: '100%',
  },
  ctaButton: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  pressed: {
    opacity: 0.8,
  },
});
