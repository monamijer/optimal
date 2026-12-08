/** Smooth scrolling unless the visitor asked for reduced motion (JS scrolling ignores the CSS rule). */
export function scrollBehavior(): ScrollBehavior {
  const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return reduce ? 'auto' : 'smooth';
}
