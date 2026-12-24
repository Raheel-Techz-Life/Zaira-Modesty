import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // "Onyx & champagne": bone paper, warm sand, near-black onyx and an antique-gold accent.
        ivory: '#F7F4EE',
        cream: '#EEE8DF',
        sand: '#DDD3C4',
        taupe: '#BCA987',
        cocoa: { DEFAULT: '#17140F', soft: '#3B352E' },
        ink: '#100E0B',
        muted: '#756D63',
        clay: { DEFAULT: '#94733F', soft: '#C9AE80' },
        sage: '#5E6B57',
        line: '#E3DBCF',
      },
      fontFamily: {
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 10px 40px -12px rgba(23, 20, 15, .16)',
        lift: '0 24px 60px -20px rgba(23, 20, 15, .30)',
      },
      keyframes: {
        'fade-up': { from: { opacity: '0', transform: 'translateY(16px)' }, to: { opacity: '1', transform: 'none' } },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'none' } },
        'slide-left': { from: { transform: 'translateX(-100%)' }, to: { transform: 'none' } },
        bump: { '0%,100%': { transform: 'scale(1)' }, '40%': { transform: 'scale(1.25)' } },
        'scale-in': { from: { opacity: '0', transform: 'scale(.96)' }, to: { opacity: '1', transform: 'none' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'ken-burns': { from: { transform: 'scale(1.08)' }, to: { transform: 'scale(1)' } },
      },
      animation: {
        'fade-up': 'fade-up .7s cubic-bezier(.2,.7,.2,1) both',
        'fade-in': 'fade-in .4s ease both',
        'slide-in': 'slide-in .45s cubic-bezier(.2,.8,.2,1) both',
        'slide-left': 'slide-left .4s cubic-bezier(.2,.8,.2,1) both',
        bump: 'bump .45s ease',
        'scale-in': 'scale-in .3s cubic-bezier(.2,.8,.2,1) both',
        marquee: 'marquee 38s linear infinite',
        'ken-burns': 'ken-burns 2.4s cubic-bezier(.2,.7,.2,1) both',
      },
    },
  },
  plugins: [],
};
export default config;
