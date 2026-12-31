import { Accessor, createSignal, onSettled } from 'solid-js';

export function useDocumentVisibility(params?: {
  callback?: (visibilityState: DocumentVisibilityState) => void;
}): Accessor<DocumentVisibilityState> {
  const [documentVisibility, setDocumentVisibility] =
    createSignal<DocumentVisibilityState>('visible');

  onSettled(() => {
    // Sync the real state on mount (the server/hydration value is always 'visible')
    setDocumentVisibility(document.visibilityState);

    const listener = () => {
      setDocumentVisibility(document.visibilityState);
      if (params) params.callback?.(document.visibilityState);
    };
    document.addEventListener('visibilitychange', listener);

    return () => document.removeEventListener('visibilitychange', listener);
  });

  return documentVisibility;
}
