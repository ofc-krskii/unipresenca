/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          indigo: '#211E46',
          midnight: '#292747',
          purple: '#51427F',
          magenta: '#C51B83',
          turquoise: '#12AAA5',
          gold: '#F2B82F',
          bg: '#F8F8FC',
          surface: '#FFFFFF',
          text: '#24243A',
          muted: '#85869A',
          border: '#ECECF2',
          // Backward-compatible semantic aliases
          navy: '#211E46',
          blue: '#51427F',
          lightBlue: '#7C6FB0',
          pale: '#F3F2FA',
          success: '#12AAA5',
          warning: '#F2B82F',
          danger: '#C51B83',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Poppins', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        xl: '12px',
        '2xl': '18px',
        '3xl': '24px',
      },
      boxShadow: {
        subtle: '0 2px 10px -2px rgba(33, 30, 70, 0.05)',
        card: '0 6px 24px -6px rgba(33, 30, 70, 0.07), 0 2px 6px -2px rgba(33, 30, 70, 0.04)',
        elevated: '0 14px 32px -8px rgba(33, 30, 70, 0.16), 0 4px 12px -4px rgba(81, 66, 127, 0.12)',
        nav: '0 -8px 28px -8px rgba(33, 30, 70, 0.12)',
      },
    },
  },
  plugins: [],
};
