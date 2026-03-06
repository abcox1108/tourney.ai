import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#102027',
        jade: '#128277',
        sand: '#f2efe7',
      },
    },
  },
  plugins: [],
} satisfies Config;
