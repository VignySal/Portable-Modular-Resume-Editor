/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        panel: {
          left: '#f8fafc',
          center: '#ffffff',
          right: '#f1f5f9',
        },
      },
    },
  },
  plugins: [],
};
