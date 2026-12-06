import { useEffect, useRef, useState } from 'react';

/**
 * Observes an element and sets isVisible=true once it enters the viewport.
 * Falls back to visible immediately if IntersectionObserver is unavailable
 * or the user prefers reduced motion.
 */
export const useScrollReveal = ({ threshold = 0.08, rootMargin = '0px 0px -24px 0px' } = {}) => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    return Boolean(reduced || !('IntersectionObserver' in window));
  });

  useEffect(() => {
    if (isVisible) return undefined;
    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible, threshold, rootMargin]);

  return { ref, isVisible };
};

export default useScrollReveal;
