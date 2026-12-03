import { createSignal, onCleanup } from 'solid-js';

/**
 * A hook that wraps copy-to-clipboard logic with a signal.
 */
export function useClipboard(params: { timeout: number } = { timeout: 2000 }) {
  const [error, setError] = createSignal<Error | null>(null);
  const [copied, setCopied] = createSignal(false);

  let copyTimeout: number | null = null;
  // Bumped on every copy/reset/dispose so results of superseded writes are ignored
  let copyId = 0;

  onCleanup(() => {
    copyId += 1;
    // `copyTimeout` is only set in the browser, so SSR disposal never touches `window`
    if (copyTimeout !== null) {
      window.clearTimeout(copyTimeout);
    }
  });

  const handleCopyResult = (value: boolean) => {
    window.clearTimeout(copyTimeout!);
    copyTimeout = window.setTimeout(() => setCopied(false), params.timeout);
    setCopied(value);
  };

  const copy = (valueToCopy: any) => {
    const id = ++copyId;
    if ('clipboard' in navigator) {
      navigator.clipboard
        .writeText(valueToCopy)
        .then(() => {
          if (id !== copyId) {
            return;
          }
          setError(null);
          handleCopyResult(true);
        })
        .catch(err => {
          if (id !== copyId) {
            return;
          }
          setError(err);
          setCopied(false);
        });
    } else {
      setError(new Error('useClipboard: navigator.clipboard is not supported'));
    }
  };

  const reset = () => {
    copyId += 1;
    setCopied(false);
    setError(null);
    window.clearTimeout(copyTimeout!);
  };

  return { copy, reset, error, copied };
}
