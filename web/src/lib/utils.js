import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Joins class names; a later Tailwind class wins over an earlier one. Components from 21st.dev expect it here. */
export const cn = (...names) => twMerge(clsx(names));
