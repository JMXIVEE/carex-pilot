/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#163832',
        darkest: '#051F20',
        pine: '#0B2B26',
        midgreen: '#235347',
        sage: '#8EB69B',
        mint: '#DAF1DE',
        navy: {
          DEFAULT: '#0B1F2A',
          card: '#122B3A',
          border: '#1E3E50',
        },
        teal: {
          brand: '#2F7F79',
          hover: '#246661',
        },
        warm: '#F6F4EE',
        line: '#E6E8E6',
        charcoal: '#1E2623',
        muted: '#52605B',
      },
      fontFamily: {
        display: ['"Manrope"', 'ui-sans-serif', 'sans-serif'],
        sans: ['"DM Sans"', 'ui-sans-serif', 'sans-serif'],
      },
      borderRadius: {
        ctrl: '10px',
        card: '16px',
        panel: '28px',
        pill: '9999px',
      },
      boxShadow: {
        soft: '0 8px 30px rgba(5, 31, 32, 0.06)',
        card: '0 2px 10px rgba(5, 31, 32, 0.04)',
      },
    },
  },
  plugins: [],
};
