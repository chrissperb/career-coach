/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        handwriting: ['Caveat', 'cursive'],
      },
      colors: {
        // The cool navy `surface.*` palette is RETIRED (warm-only is the rule
        // now). The class names are remapped to the warm theme tokens so any
        // remaining `bg-surface-*` in preserved components (Prep Package,
        // Rolodex, Live Interview) renders warm AND theme-aware in light + dark,
        // without rewriting those preserved graphics. Depth order preserved
        // (900 darkest → 600 lightest).
        surface: {
          950: 'var(--bg-header)',
          900: 'var(--surface-input)',
          800: 'var(--surface-card)',
          700: 'var(--border-card)',
          600: 'var(--track)',
        },
        // Warm parchment palette
        paper: {
          50:  '#fefdf9',
          100: '#faf6ee',
          200: '#f2ead8',
          300: '#e6d9c2',
          400: '#d4c3a0',
          500: '#b8a07c',
          600: '#8c7556',
        },
      },
    },
  },
  plugins: [],
}
