export const tokens = {
  dark: {
    colors: {
      background: '#0F0F0F',
      backgroundAlt: '#1E293B',
      surface: '#1E293B',
      surfaceElevated: '#263447',
      border: '#2E3F55',
      borderFocus: '#DC2626',

      accent: '#DC2626',
      accentHover: '#B91C1C',
      accentSoft: '#DC262618',
      accentGlow: '#DC262640',
      /** Wash behind the transcript line being spoken. */
      activeLine: '#DC262624',

      timestamp: '#38BDF8',
      timestampBg: '#38BDF815',
      /** Background behind search matches inside transcript lines. */
      searchHighlight: '#F59E0B47',

      textPrimary: '#F8FAFC',
      textSecondary: '#94A3B8',
      // ≥ 4.5:1 on background, surface and surfaceElevated (WCAG AA body text).
      textMuted: '#8E9CB2',
      textOnAccent: '#FFFFFF',

      success: '#22C55E',
      successSoft: '#22C55E15',
      error: '#EF4444',
      errorSoft: '#EF44441A',
      warning: '#F59E0B',

      navBackground: '#0A0A0A',
      navBorder: '#1E293B',
      tabActive: '#DC2626',
      tabInactive: '#8E9CB2',

      overlay: 'rgba(0,0,0,0.55)',
      /** Letterbox behind video; black in both themes. */
      media: '#000000',
    },
    shadows: {
      card: '0 4px 24px rgba(0,0,0,0.4)',
      input: '0 0 0 3px rgba(220,38,38,0.2)',
      button: '0 4px 16px rgba(220,38,38,0.4)',
      glow: '0 0 32px rgba(220,38,38,0.15)',
    },
  },
  light: {
    colors: {
      background: '#F8FAFC',
      backgroundAlt: '#FFFFFF',
      surface: '#FFFFFF',
      surfaceElevated: '#F1F5F9',
      border: '#E2E8F0',
      borderFocus: '#DC2626',

      accent: '#DC2626',
      accentHover: '#B91C1C',
      accentSoft: '#DC262610',
      accentGlow: '#DC262625',
      activeLine: '#DC26261A',

      timestamp: '#0284C7',
      timestampBg: '#E0F2FE',
      searchHighlight: '#FDE68A',

      textPrimary: '#0F172A',
      textSecondary: '#475569',
      // ≥ 4.5:1 on background, surface and surfaceElevated (WCAG AA body text).
      textMuted: '#5F6E84',
      textOnAccent: '#FFFFFF',

      success: '#16A34A',
      successSoft: '#16A34A14',
      error: '#DC2626',
      errorSoft: '#DC262612',
      warning: '#D97706',

      navBackground: '#FFFFFF',
      navBorder: '#E2E8F0',
      tabActive: '#DC2626',
      tabInactive: '#5F6E84',

      overlay: 'rgba(15,23,42,0.45)',
      media: '#000000',
    },
    shadows: {
      card: '0 2px 12px rgba(0,0,0,0.08)',
      input: '0 0 0 3px rgba(220,38,38,0.15)',
      button: '0 4px 14px rgba(220,38,38,0.35)',
      glow: '0 0 24px rgba(220,38,38,0.08)',
    },
  },
} as const;

export type ThemeMode = 'dark' | 'light';

/**
 * What the user picked. Distinct from ThemeMode, which is the resolved value
 * actually used to look up colours — 'system' resolves to one or the other.
 */
export type ThemePreference = ThemeMode | 'system';

export type ThemeColors = (typeof tokens)['dark']['colors'];
export type ThemeShadowStrings =
  | (typeof tokens)['dark']['shadows']
  | (typeof tokens)['light']['shadows'];
