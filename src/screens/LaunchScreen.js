import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppButton, AppCard, AppIconButton, ScreenContainer } from '../components';
import { useTheme } from '../theme';

/**
 * Foundation screen demonstrating the centralized BeatCloud design tokens
 * and reusable UI primitives without introducing feature screens.
 */
export function LaunchScreen() {
  const { colors, radius, spacing, typography } = useTheme();
  const [iconActive, setIconActive] = useState(true);
  const [isLoadingDemo, setIsLoadingDemo] = useState(false);

  const tokenStyles = useMemo(
    () => ({
      scrollContent: {
        paddingVertical: spacing.xl,
        gap: spacing.xl,
      },
      header: {
        gap: spacing.xs,
      },
      badge: {
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.surface,
        borderColor: colors.primaryOrange,
        borderRadius: radius.full,
        paddingVertical: spacing.xs,
        paddingHorizontal: spacing.md,
        marginBottom: spacing.sm,
      },
      badgeDot: {
        width: spacing.sm,
        height: spacing.sm,
        borderRadius: radius.full,
        backgroundColor: colors.primaryOrange,
        marginRight: spacing.sm,
      },
      badgeLabel: {
        color: colors.primaryOrange,
      },
      cardContent: {
        gap: spacing.md,
      },
      row: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.md,
      },
      buttonGroup: {
        gap: spacing.sm,
      },
      statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      },
      statusDotSuccess: {
        width: spacing.sm,
        height: spacing.sm,
        borderRadius: radius.full,
        backgroundColor: colors.success,
      },
    }),
    [colors, radius, spacing]
  );

  const handleToggleLoading = () => {
    setIsLoadingDemo((prev) => !prev);
  };

  return (
    <ScreenContainer>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, tokenStyles.scrollContent]}
        showsVerticalScrollIndicator={false}
      >
        <View style={tokenStyles.header}>
          <View style={[styles.badge, tokenStyles.badge]}>
            <View style={tokenStyles.badgeDot} />
            <Text style={[typography.label, tokenStyles.badgeLabel]}>Design Foundation</Text>
          </View>
          <Text style={typography.largeHeading}>BeatCloud</Text>
          <Text style={typography.secondary}>
            Centralized black-and-orange design system and reusable primitives.
          </Text>
        </View>

        <AppCard bordered style={tokenStyles.cardContent}>
          <Text style={typography.sectionHeading}>Typography & Surfaces</Text>
          <Text style={typography.body}>
            Consistent dark surfaces, typography hierarchy, and spacing tokens ready for Android
            and iOS feature modules.
          </Text>
          <View style={tokenStyles.statusRow}>
            <View style={tokenStyles.statusDotSuccess} />
            <Text style={typography.secondary}>Safe area and dark status bar active</Text>
          </View>
        </AppCard>

        <AppCard bordered elevated style={tokenStyles.cardContent}>
          <Text style={typography.sectionHeading}>Interactive Primitives</Text>

          <View style={tokenStyles.buttonGroup}>
            <AppButton
              title={isLoadingDemo ? 'Loading...' : 'Toggle Loading State'}
              variant="primary"
              loading={isLoadingDemo}
              onPress={handleToggleLoading}
            />
            <AppButton
              title={isLoadingDemo ? 'Reset Button State' : 'Secondary Action'}
              variant="secondary"
              onPress={handleToggleLoading}
            />
            <AppButton title="Disabled Action" variant="primary" disabled />
          </View>

          <View style={tokenStyles.row}>
            <AppIconButton
              iconName={iconActive ? 'heart' : 'heart-outline'}
              active={iconActive}
              size={48}
              accessibilityLabel="Toggle active icon state"
              onPress={() => setIconActive((prev) => !prev)}
            />
            <AppIconButton
              iconName="options-outline"
              active={false}
              size={40}
              accessibilityLabel="Inactive icon sample"
            />
            <Text style={typography.secondary}>
              {iconActive ? 'Icon button: active' : 'Icon button: inactive'}
            </Text>
          </View>
        </AppCard>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  badge: {
    borderWidth: 1,
  },
});
