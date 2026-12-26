import { onSettled } from 'solid-js';

/**
 * Calls `onPageLeave` when the mouse leaves the document.
 */
export function usePageLeave(onPageLeave: () => void) {
  onSettled(() => {
    const handler = () => onPageLeave();
    document.documentElement.addEventListener('mouseleave', handler);
    return () => document.documentElement.removeEventListener('mouseleave', handler);
  });
}
