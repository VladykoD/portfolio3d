import { MutableRefObject, useEffect, useState } from 'react';

export function useIsVisible(
  ref: MutableRefObject<HTMLElement | HTMLDivElement | null>,
  threshold = 0,
  rootMargin = '0%',
) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !ref.current) {
      return;
    }

    const element = ref.current;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === element) {
            setActive(entry.isIntersecting);
          }
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(element);

    return () => {
      observer.unobserve(element);
      observer.disconnect();
      setActive(false);
    };
  }, [ref, threshold, rootMargin]);

  return active;
}
