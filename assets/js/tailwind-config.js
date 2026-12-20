/* Tailwind theme for the secondary pages.
   Mirrors the inline config in index.html; keep the two in sync if the palette or fonts change. */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        lapis: { 950: '#0A1240', 900: '#101B52', 800: '#18276B', 700: '#22348A', 500: '#4C5FC7', 300: '#9AA7F0' },
        firooze: { DEFAULT: '#2EC4B6', light: '#7FE3D8', deep: '#138F84' },
        saffron: { DEFAULT: '#F5B82E', light: '#FFD978' },
        anar: { DEFAULT: '#E5484D', light: '#FF8A8E' },
        mist: '#E9F5F3',
      },
      fontFamily: {
        display: ['Lalezar', 'Vazirmatn', 'sans-serif'],
        body: ['Vazirmatn', 'Tahoma', 'sans-serif'],
      },
    },
  },
};
