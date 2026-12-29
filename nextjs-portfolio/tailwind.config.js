/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{ts,tsx}'],
  theme: {
    // The design has one breakpoint: base classes are desktop, `phone:` is 640px and below.
    screens: { phone: { max: '640px' } },
    extend: {
      colors: {
        // Text and dark backgrounds
        ink: '#06305F',
        navy: '#0B4A8F',
        // Blues
        sky: { DEFAULT: '#2FA3DD', light: '#8FD0F1', pale: '#CDEAFB' },
        ice: '#E6F4FC',
        // Greens
        leaf: { DEFAULT: '#2A7B36', bright: '#409C4A', text: '#1F6A2B', pale: '#E3F4E5' },
        mint: '#F3FAF3',
        // Yellow and orange
        sun: { DEFAULT: '#FFC72C', soft: '#FFD65E', pale: '#FFE38F' },
        orange: { DEFAULT: '#FF9A3C', soft: '#FFC590', deep: '#E8650A' },
      },
      fontFamily: {
        display: ['var(--font-poppins)', 'system-ui', 'sans-serif'],
        body: ['var(--font-mukta)', 'system-ui', 'sans-serif'],
        'kn-display': ['var(--font-baloo-tamma)', 'var(--font-noto-kannada)', 'sans-serif'],
        kn: ['var(--font-noto-kannada)', 'sans-serif'],
      },
      keyframes: {
        ring: {
          from: { outline: '0 solid rgba(255,199,44,.8)', outlineOffset: '0' },
          to: { outline: '14px solid rgba(255,199,44,0)', outlineOffset: '10px' },
        },
        nudge: { from: { transform: 'translateX(-3px)' }, to: { transform: 'translateX(5px)' } },
        more: { from: { transform: 'translateX(-2px)' }, to: { transform: 'translateX(4px)' } },
        scan: { from: { transform: 'translateY(4%)' }, to: { transform: 'translateY(96%)' } },
      },
      animation: {
        ring: 'ring 2.4s ease-out infinite',
        nudge: 'nudge 1.2s ease-in-out infinite alternate',
        more: 'more .7s ease-in-out 4 alternate',
        scan: 'scan 1.8s ease-in-out infinite alternate',
      },
    },
  },
  plugins: [],
}
