/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        paddy: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        gold: {
          50: '#fffbeb',
          100: '#fef3c7',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
        },
        earth: {
          50: '#faf9f5',
          100: '#f3efe6',
          200: '#e6dfd0',
          300: '#d3c7b0',
          600: '#786951',
          700: '#5c4f3d',
          800: '#42392c',
        }
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'agri': '0 4px 20px -2px rgba(20, 83, 45, 0.06), 0 2px 8px -2px rgba(20, 83, 45, 0.04)',
        'agri-lg': '0 12px 32px -4px rgba(20, 83, 45, 0.10), 0 4px 12px -2px rgba(20, 83, 45, 0.05)',
      }
    },
  },
  plugins: [],
}
