/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
           50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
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
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
          800: '#065f46',
          900: '#064e3b',
        },
      },
      boxShadow: {
        glow: '0 20px 60px rgba(15, 23, 42, 0.18)',
      },
      fontFamily: {
        display: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      backgroundImage: {
        'menu-grid': 'radial-gradient(circle at top left, rgba(16,185,129,0.18), transparent 30%), radial-gradient(circle at top right, rgba(250,204,21,0.16), transparent 25%), linear-gradient(180deg, rgba(255,255,255,0.95), rgba(247,245,241,1))',
      },
    },
  },
  plugins: [],
};
