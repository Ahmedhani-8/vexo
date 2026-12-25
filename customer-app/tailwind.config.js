/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          50: 'rgb(var(--ink-50) / <alpha-value>)',
          100: 'rgb(var(--ink-100) / <alpha-value>)',
          200: 'rgb(var(--ink-200) / <alpha-value>)',
          300: 'rgb(var(--ink-300) / <alpha-value>)',
          400: 'rgb(var(--ink-400) / <alpha-value>)',
          500: 'rgb(var(--ink-500) / <alpha-value>)',
          600: 'rgb(var(--ink-600) / <alpha-value>)',
          700: 'rgb(var(--ink-700) / <alpha-value>)',
          800: 'rgb(var(--ink-800) / <alpha-value>)',
          900: 'rgb(var(--ink-900) / <alpha-value>)',
          950: 'rgb(var(--ink-950) / <alpha-value>)',
        },
        sand: {
          50: '#fffaf4',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
        },
        brand: {
          50: '#eefdf8',
          100: '#d3faea',
          200: '#a7f3d0',
          300: '#6ee7b7',
          400: 'hsl(var(--brand-h), var(--brand-s), min(calc(var(--brand-l) + 30%), 95%))',
          500: 'hsl(var(--brand-h), var(--brand-s), var(--brand-l))',
          600: 'hsl(var(--brand-h), var(--brand-s), max(calc(var(--brand-l) - 10%), 10%))',
          700: 'hsl(var(--brand-h), var(--brand-s), max(calc(var(--brand-l) - 20%), 10%))',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      boxShadow: {
        glow: '0 20px 60px rgba(15, 23, 42, 0.18)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Cairo"', 'ui-sans-serif', 'system-ui'],
        display: ['"Plus Jakarta Sans"', '"Cairo"', 'ui-sans-serif', 'system-ui'],
      },
      backgroundImage: {
        'menu-grid': 'radial-gradient(circle at top left, rgba(108,92,255,0.18), transparent 28%), radial-gradient(circle at top right, rgba(255,77,157,0.14), transparent 24%), radial-gradient(circle at bottom left, rgba(0,212,255,0.12), transparent 18%), linear-gradient(180deg, rgba(17,20,35,0.85), rgba(9,11,20,1))',
      },
    },
  },
  plugins: [],
};
