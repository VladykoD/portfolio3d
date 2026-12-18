import { useCallback, useEffect } from 'react';

const ESCAPE_KEY = 'Escape';
const ESCAPE_KEY_CODE = 27;

export const useEscape = (condition: boolean, callback: () => void) => {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY || event.keyCode === ESCAPE_KEY_CODE) {
        callback();
      }
    },
    [callback],
  );

  useEffect(() => {
    if (!condition) return;

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [condition, handleKeyDown]);
};
