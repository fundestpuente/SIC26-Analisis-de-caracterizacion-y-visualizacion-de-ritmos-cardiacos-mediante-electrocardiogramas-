/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        clinical: {
          50: '#F8FAFC',
          100: '#F1F5F9',
          200: '#E2E8F0',
          300: '#CBD5E1',
          400: '#94A3B8',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#0F172A',
        },
        navy: {
          DEFAULT: '#0F172A',
          card: '#1E293B',
          accent: '#0284C7',
          light: '#38BDF8',
        },
        ecg: {
          paper: '#FFF5F5',
          gridMinor: '#FECDD3',
          gridMajor: '#FB7185',
          digitalBg: '#090D16',
          digitalGrid: '#1E293B',
          traceNavy: '#0F172A',
          traceBlue: '#0284C7',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'Courier New', 'monospace'],
      },
    },
  },
  plugins: [],
}
