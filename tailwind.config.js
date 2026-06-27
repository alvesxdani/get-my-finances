/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: '#5145CD',
        'on-primary': '#FFFFFF',
        'primary-container': '#E5DEFF',
        'on-primary-container': '#170564',
        'secondary-container': '#E4DFF8',
        'on-secondary-container': '#1B1A2D',
        tertiary: '#9A3F6E',
        'tertiary-container': '#FFD9E6',
        'on-tertiary-container': '#3D0524',
        surface: '#FBF8FF',
        'surface-lowest': '#FFFFFF',
        'surface-low': '#F5F2FB',
        'surface-container': '#EFEDF6',
        'surface-high': '#E9E7F0',
        'surface-highest': '#E3E1EA',
        'on-surface': '#1B1B21',
        'on-surface-variant': '#47464F',
        outline: '#787680',
        'outline-variant': '#C8C5D2',
        error: '#BA1A1A',
        'error-container': '#FFDAD6',
        'on-error-container': '#410002',
        success: '#1F6E43',
      },
      fontFamily: {
        sans: ['Roboto', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
