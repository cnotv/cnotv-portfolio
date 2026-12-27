/**
 * Whether the visitor asked their system for less motion.
 * @returns False while the page is written into the HTML at build time, where nobody is visiting.
 */
export const prefersReducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
