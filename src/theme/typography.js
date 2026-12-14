import { colors } from './colors';

export const fontWeights = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
};

export const typography = {
  largeHeading: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: fontWeights.extrabold,
    letterSpacing: -0.5,
    color: colors.primaryText,
  },
  screenHeading: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: fontWeights.bold,
    letterSpacing: -0.3,
    color: colors.primaryText,
  },
  sectionHeading: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: fontWeights.semibold,
    letterSpacing: -0.1,
    color: colors.primaryText,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: fontWeights.regular,
    color: colors.primaryText,
  },
  secondary: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: fontWeights.regular,
    color: colors.secondaryText,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.secondaryText,
  },
  button: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.2,
    color: colors.primaryText,
  },
  headlineLgMobile: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: fontWeights.semibold,
    letterSpacing: -0.2,
    color: colors.primaryText,
  },
  headlineMd: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: fontWeights.semibold,
    letterSpacing: -0.1,
    color: colors.primaryText,
  },
  titleMd: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0,
    color: colors.primaryText,
  },
  bodySm: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: fontWeights.regular,
    letterSpacing: 0.1,
    color: colors.secondaryText,
  },
  labelSm: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: fontWeights.semibold,
    letterSpacing: 0.3,
  },
  monoSm: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: fontWeights.medium,
    letterSpacing: 0,
    fontVariant: ['tabular-nums'],
    color: colors.secondaryText,
  },
};
