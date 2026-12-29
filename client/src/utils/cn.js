import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teaches tailwind-merge our own names, so `text-body text-ink` keeps both classes.
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['alert', 'title', 'lead', 'body', 'small'] }],
      rounded: [{ rounded: ['control', 'sheet'] }],
      'min-h': [{ 'min-h': ['touch', 'control', 'urgent'] }],
      shadow: [{ shadow: ['raise', 'float', 'sheet'] }],
    },
  },
});

export const cn = (...classes) => merge(clsx(classes));
