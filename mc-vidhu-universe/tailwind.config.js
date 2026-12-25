/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#050506',
        obsidian: '#0A0A0D',
        crimson: '#D90429',
        'crimson-deep': '#9E021D',
        bone: '#F4F3EE',
        silver: '#A1A1A8',
      },
      fontFamily: {
        display: ['Anton', 'Impact', 'sans-serif'],
        editorial: ['Syne', 'Inter', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
