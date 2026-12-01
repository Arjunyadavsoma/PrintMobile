/**
 * Printelyx design tokens — single source of truth for the visual language.
 * Values are documented in docs/android/DESIGN_SYSTEM.md.
 */

export const colors = {
  brand: {
    primary: '#173BD6',
    primaryPressed: '#1330B4',
    primaryLight: '#3D5CE8',
    primarySoft: '#E2E8FB',
    primaryFaint: '#F0F3FE',
    onPrimary: '#FFFFFF',
  },
  merchant: {
    steelBlue: '#3E5C76',
    blueViolet: '#5B4FC9',
    steelSoft: '#E7EEF4',
    violetSoft: '#E9E7FA',
  },
  semantic: {
    success: '#1E8E5A',
    successSoft: '#DFF3E9',
    warning: '#C77700',
    warningSoft: '#FCF0DC',
    danger: '#D14343',
    dangerSoft: '#FBE4E4',
    info: '#175CD3',
    infoSoft: '#E1EBFB',
  },
  neutral: {
    ink: '#0F1B33',
    slate: '#475069',
    muted: '#7A8299',
    border: '#E2E8F0',
    borderStrong: '#CBD5E1',
    surface: '#FFFFFF',
    background: '#F7F9FC',
    inverseInk: '#F2F5FA',
    inverseSlate: '#B9C1D4',
    inverseMuted: '#8B94AB',
    inverseBorder: '#23304A',
    inverseSurface: '#111A2E',
    inverseBackground: '#0B1220',
    overlay: 'rgba(15, 27, 51, 0.55)',
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  display: {fontSize: 32, lineHeight: 40, fontWeight: '700'},
  title: {fontSize: 24, lineHeight: 32, fontWeight: '700'},
  heading: {fontSize: 20, lineHeight: 28, fontWeight: '600'},
  subheading: {fontSize: 17, lineHeight: 24, fontWeight: '600'},
  body: {fontSize: 15, lineHeight: 22, fontWeight: '400'},
  caption: {fontSize: 13, lineHeight: 18, fontWeight: '400'},
  micro: {fontSize: 11, lineHeight: 14, fontWeight: '500'},
} as const;

export const elevation = {
  none: {
    shadowColor: '#0F1B33',
    shadowOffset: {width: 0, height: 0},
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  low: {
    shadowColor: '#0F1B33',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  medium: {
    shadowColor: '#0F1B33',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
  },
  high: {
    shadowColor: '#0F1B33',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 12,
  },
} as const;

export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
} as const;

export const layout = {
  /** Minimum accessible touch target (dp). */
  touchTarget: 44,
  screenPadding: spacing.lg,
  /** Content caps on tablets so lists never stretch absurdly. */
  contentMaxWidth: 640,
  tabBarHeight: 56,
  headerHeight: 56,
} as const;
