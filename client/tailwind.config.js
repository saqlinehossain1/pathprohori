// Values live in src/styles/tokens.css.
const color = (name) => `rgb(var(--c-${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  // On touch, a hover look would stay on after the tap.
  future: { hoverOnlyWhenSupported: true },
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        page: color('page'),
        surface: color('surface'),
        tint: color('tint'),
        ink: color('ink'),
        muted: color('muted'),
        line: color('line'),
        edge: color('edge'),
        primary: { DEFAULT: color('primary'), on: color('on-primary') },
        sos: { DEFAULT: color('sos'), on: color('on-sos') },
        danger: color('danger'),
        logo: { petal: color('petal'), rose: color('rose'), wine: color('wine') },
        deep: { DEFAULT: color('deep'), low: color('deep-low'), on: color('on-deep'), muted: color('deep-muted') },
        hazard: { DEFAULT: color('hazard'), on: color('on-hazard') },
        scrim: color('scrim'),
      },
      // Latin letters come from Jakarta; it has no Bangla, so those fall through to Anek Bangla.
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Anek Bangla', 'Noto Sans Bengali', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        alert: ['2.125rem', { lineHeight: '1.3', fontWeight: '800', letterSpacing: '-0.02em' }],
        title: ['1.375rem', { lineHeight: '1.32', fontWeight: '700', letterSpacing: '-0.01em' }],
        lead: ['1.125rem', { lineHeight: '1.45', fontWeight: '600' }],
        body: ['1rem', { lineHeight: '1.5' }],
        small: ['0.875rem', { lineHeight: '1.43' }],
      },
      borderRadius: {
        control: 'var(--radius-control)',
        sheet: 'var(--radius-sheet)',
      },
      minHeight: { touch: '2.75rem', control: '3.25rem', urgent: '3.75rem' },
      transitionTimingFunction: { settle: 'var(--ease-out)', glide: 'var(--ease-glide)' },
      transitionDuration: { quick: 'var(--time-quick)', move: 'var(--time-move)', glide: 'var(--time-glide)' },
      boxShadow: {
        raise: 'var(--shadow-raise)',
        float: 'var(--shadow-float)',
        sheet: 'var(--shadow-sheet)',
      },
    },
  },
  plugins: [],
};
