/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        tintoza: {
          ivory: '#F8F1E6',
          beige: '#E6D5C1',
          sand: '#F2EAE0',
          cream: '#FAF6F0',
          taupe: '#8C6F54',
          gold: '#D4AF7A',
          border: '#DEC49E',
          brown: '#4B2E1E',
          darkBrown: '#382216',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
