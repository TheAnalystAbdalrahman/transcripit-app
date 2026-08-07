import { tokens } from './tokens';

export { tokens };
export type { ThemeMode, ThemePreference, ThemeColors, ThemeShadowStrings } from './tokens';

export const layout = {
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 },
  radius: { sm: 8, md: 14, lg: 20, xl: 28, full: 999 },
  font: {
    displayBold: 'SpaceGrotesk_700Bold',
    displaySemiBold: 'SpaceGrotesk_600SemiBold',
    body: 'Inter_400Regular',
    bodyMedium: 'Inter_500Medium',
    bodySemiBold: 'Inter_600SemiBold',
    mono: 'JetBrainsMono_400Regular',
  },
} as const;

/** @deprecated use `layout` — kept for gradual migration */
export const theme = {
  ...layout,
  colors: tokens.dark.colors,
};
