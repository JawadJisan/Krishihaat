/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        khet: '#F4F6EE', ink: '#1E2A1B', muted: '#5F6B57', line: '#D5DDC8',
        dhan: { DEFAULT: '#2F5D2B', 700: '#234620', 800: '#1A3518', 500: '#3F7A39', 100: '#DCE7CF', 50: '#EEF3E6' },
        shorshe: { DEFAULT: '#E2A615', 600: '#C48C08', 100: '#FBEFC9', 50: '#FDF7E3' },
        nodi: { DEFAULT: '#2B6A84', 100: '#D8E8EE' },
        maati: '#7A5233',
      },
      fontFamily: { display: ['Fraunces', 'Georgia', 'serif'], sans: ['"Hind Siliguri"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
};
