/** @type {import('tailwindcss').Config} */
const v = (name) => `var(--${name})`;
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: v('bg'), 'bg-soft': v('bg-soft'), surface: v('surface'), 'surface-2': v('surface-2'),
        border: v('border'), text: v('text'), muted: v('text-muted'),
        accent: v('accent'), 'accent-hover': v('accent-hover'), 'accent-soft': v('accent-soft'),
        'accent-contrast': v('accent-contrast'), 'accent-btn': v('accent-btn'), 'accent-text': v('accent-text'), 'accent-fill': v('accent-fill'), track: v('track'), progress: v('progress'), sage: v('sage'), 'sage-soft': v('sage-soft'),
      },
      fontFamily: {
        serif: ['Literata', 'Georgia', 'Cambria', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        dyslexic: ['OpenDyslexic', 'Comic Sans MS', 'sans-serif'],
      },
      boxShadow: { card: 'var(--shadow)' },
    },
  },
  plugins: [],
};
