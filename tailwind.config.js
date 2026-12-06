/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        abyss: {
          950: '#07050e',
          900: '#0b0716',
          850: '#100a20',
          800: '#160e2b',
          700: '#221640',
          600: '#31205c',
        },
        aurum: { 300: '#f6e2a8', 400: '#e9c46a', 500: '#d4a53a', 600: '#a97c22' },
        arcane: { 300: '#bda6ff', 400: '#9a7bff', 500: '#7c5cff', 600: '#5f3fe0' },
        soul: { 300: '#8fe8ff', 400: '#4fd4f5', 500: '#1fb6de' },
      },
      fontFamily: {
        display: ['Cinzel', 'serif'],
        body: ['"Be Vietnam Pro"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 24px rgba(124,92,255,0.35)',
        gold: '0 0 20px rgba(233,196,106,0.35)',
      },
      backgroundImage: {
        'radial-arena':
          'radial-gradient(ellipse at 50% 10%, rgba(124,92,255,0.18), transparent 55%), radial-gradient(ellipse at 50% 100%, rgba(31,182,222,0.10), transparent 60%)',
      },
      keyframes: {
        floaty: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
      },
      animation: {
        floaty: 'floaty 5s ease-in-out infinite',
        shimmer: 'shimmer 6s linear infinite',
      },
    },
  },
  plugins: [],
};
