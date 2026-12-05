import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '../components/ScreenContainer';
import { SurfaceCard } from '../components/SurfaceCard';
import { useTheme } from '../theme';

/**
 * Minimal bootstrap screen verifying the BeatCloud black-and-orange foundation.
 */
export function LaunchScreen() {
  const { colors, spacing, typography } = useTheme();

  const dynamicStyles = useMemo(
    () => ({
      badge: {
        backgroundColor: colors.secondaryBackground,
        borderColor: colors.primaryAccent,
      },
      accentBar: {
        backgroundColor: colors.primaryAccent,
      },
      accentHighlight: {
        backgroundColor: colors.secondaryAccent,
      },
      cardBorder: {
        borderColor: colors.primaryAccent,
      },
      spacingBottomSm: {
        marginBottom: spacing.sm,
      },
      spacingBottomMd: {
        marginBottom: spacing.md,
      },
      spacingBottomLg: {
        marginBottom: spacing.lg,
      },
    }),
    [colors, spacing]
  );

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.content}>
        <View style={[styles.badge, dynamicStyles.badge, dynamicStyles.spacingBottomMd]}>
          <View style={[styles.badgeDot, dynamicStyles.accentBar]} />
          <Text style={typography.label}>Initialized</Text>
        </View>

        <Text style={[typography.title, dynamicStyles.spacingBottomSm]}>BeatCloud</Text>
        <Text style={[typography.subtitle, styles.centeredText, dynamicStyles.spacingBottomLg]}>
          Cross-platform music streaming foundation
        </Text>

        <SurfaceCard style={[styles.card, dynamicStyles.cardBorder]}>
          <View style={[styles.accentStrip, dynamicStyles.spacingBottomMd]}>
            <View style={[styles.accentSegmentPrimary, dynamicStyles.accentBar]} />
            <View style={[styles.accentSegmentSecondary, dynamicStyles.accentHighlight]} />
          </View>
          <Text style={typography.body}>
            Project configured for Android and iOS using Expo and JavaScript.
          </Text>
        </SurfaceCard>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  centeredText: {
    textAlign: 'center',
  },
  card: {
    borderWidth: 1,
  },
  accentStrip: {
    flexDirection: 'row',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  accentSegmentPrimary: {
    flex: 2,
  },
  accentSegmentSecondary: {
    flex: 1,
  },
});
