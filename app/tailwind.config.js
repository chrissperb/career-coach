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
        // Legacy dark surface colors (still used in header + interview/new views)
        surface: {
          950: '#0a0d14',
          900: '#0f1422',
          800: '#161c2e',
          700: '#1e2740',
          600: '#263350',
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
