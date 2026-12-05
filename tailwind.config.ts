import type { Config } from 'tailwindcss'

export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        amber: {
          50: '#fff9ed',
          100: '#fff0c7',
          200: '#ffdf85',
          300: '#ffc34e',
          400: '#f9a927',
          500: '#f59e0b',
          600: '#d98206',
        },
        coral: '#f26b5e',
      },
      fontFamily: {
        sans: ['Inter', 'Plus Jakarta Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 24px 70px rgba(24, 22, 19, 0.09)',
        glow: '0 0 0 5px rgba(245, 158, 11, 0.13)',
      },
      backgroundImage: {
        'sunrise-grid': 'linear-gradient(rgba(245, 158, 11, 0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(245, 158, 11, 0.06) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
} satisfies Config
