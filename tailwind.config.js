/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#DC2626',
        'primary-hover': '#B91C1C',
        'surface-dark': '#0F172A',
        'surface-elevated': '#1E293B',
        'surface-highlight': '#334155',
        'background-light': '#F8FAFC',
        'surface-light': '#FFFFFF',
        'text-primary-dark': '#F1F5F9',
        'text-primary-light': '#0F172A',
        'text-secondary-dark': '#94A3B8',
        'text-secondary-light': '#64748B',
        'text-tertiary-dark': '#64748B',
        'text-tertiary-light': '#94A3B8',
        'accent-timestamp': '#38BDF8',
        'accent-timestamp-bg': '#0C4A6E',
        'accent-timestamp-light-bg': '#E0F2FE',
        'active-segment': '#1E293B',
        'active-segment-light': '#F0F9FF',
      },
    },
  },
  plugins: [],
};
