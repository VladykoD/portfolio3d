import { MutableRefObject, useEffect } from 'react';

function matchesAnySelector(target: HTMLElement, selectors?: readonly string[]): boolean {
  return Boolean(selectors?.some((selector) => Boolean(target.closest(selector))));
}

export const useOutsideClick = <T>(
  ref: MutableRefObject<T>,
  handler: ((e?: MouseEvent | TouchEvent) => void) | undefined,
  exclude?: Array<string>,
  safe?: Array<string>,
) => {
  useEffect(() => {
    let mounted = true;

    if (!handler) {
      return;
    }

    const refs = Array.isArray(ref) ? [...ref] : [ref];
    const listener = (event: MouseEvent | TouchEvent) => {
      const targetElement = event.target;
      if (!(targetElement instanceof HTMLElement)) {
        return;
      }

      const isExcluded = matchesAnySelector(targetElement, exclude);
      const isInsideAnyRef = refs.reduce((acc, item) => {
        const containsTarget = !item.current || item.current.contains(targetElement);
        return isExcluded ? false : acc || containsTarget;
      }, false);

      if (isInsideAnyRef) {
        return;
      }

      if (matchesAnySelector(targetElement, safe)) {
        return;
      }

      if (mounted) {
        handler(event);
      }
    };

    document.addEventListener('mouseup', listener);
    document.addEventListener('touchend', listener);

    return () => {
      mounted = false;
      document.removeEventListener('mouseup', listener);
      document.removeEventListener('touchend', listener);
    };
  }, [ref, handler]);
};
