/**
 * Theme provider: resolves the active palette (light/dark) and exposes it
 * through `useTheme`. Dark mode follows the system setting by default.
 */
import React, {createContext, useContext, useMemo} from 'react';
import {useColorScheme} from 'react-native';
import {colors, elevation, layout, motion, radii, spacing, typography} from './tokens';

export interface ThemePalette {
  brand: typeof colors.brand;
  merchant: typeof colors.merchant;
  semantic: typeof colors.semantic;
  ink: string;
  inkSecondary: string;
  inkMuted: string;
  border: string;
  borderStrong: string;
  surface: string;
  surfaceRaised: string;
  background: string;
  onPrimary: string;
  overlay: string;
  /** Soft tint of the brand for selection backgrounds. */
  brandSoft: string;
  brandFaint: string;
}

const lightPalette: ThemePalette = {
  brand: colors.brand,
  merchant: colors.merchant,
  semantic: colors.semantic,
  ink: colors.neutral.ink,
  inkSecondary: colors.neutral.slate,
  inkMuted: colors.neutral.muted,
  border: colors.neutral.border,
  borderStrong: colors.neutral.borderStrong,
  surface: colors.neutral.surface,
  surfaceRaised: colors.neutral.surface,
  background: colors.neutral.background,
  onPrimary: colors.brand.onPrimary,
  overlay: colors.neutral.overlay,
  brandSoft: colors.brand.primarySoft,
  brandFaint: colors.brand.primaryFaint,
};

const darkPalette: ThemePalette = {
  brand: colors.brand,
  merchant: colors.merchant,
  semantic: colors.semantic,
  ink: colors.neutral.inverseInk,
  inkSecondary: colors.neutral.inverseSlate,
  inkMuted: colors.neutral.inverseMuted,
  border: colors.neutral.inverseBorder,
  borderStrong: colors.neutral.borderStrong,
  surface: colors.neutral.inverseSurface,
  surfaceRaised: '#1A2740',
  background: colors.neutral.inverseBackground,
  onPrimary: colors.brand.onPrimary,
  overlay: colors.neutral.overlay,
  brandSoft: '#22337A',
  brandFaint: '#18225C',
};

export interface Theme {
  mode: 'light' | 'dark';
  palette: ThemePalette;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  elevation: typeof elevation;
  motion: typeof motion;
  layout: typeof layout;
}

const ThemeContext = createContext<Theme | null>(null);

export function ThemeProvider({children}: {children: React.ReactNode}) {
  const systemScheme = useColorScheme();
  const mode = systemScheme === 'dark' ? 'dark' : 'light';
  const theme = useMemo<Theme>(
    () => ({
      mode,
      palette: mode === 'dark' ? darkPalette : lightPalette,
      spacing,
      radii,
      typography,
      elevation,
      motion,
      layout,
    }),
    [mode],
  );
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return theme;
}
