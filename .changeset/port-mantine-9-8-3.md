---
'bagon-hooks': patch
---

Sync with Mantine 9.8.2 and 9.8.3 hook fixes.

- `useSplitter`: `getHandleProps({ index, disabled })` disables a single handle (`aria-disabled`, `tabIndex={-1}`, `data-index`, `data-disabled`); disabling or removing the handle being dragged ends the drag. Double-click reset now works in Solid (`onDblClick`; the previous `onDoubleClick` prop never fired).
- `useFocusWithin`: `focused` starts `true` when the target already contains focus, and resets when the target is removed or the ref is cleared.
- `useDocumentVisibility`: reports the real visibility state on mount (it stayed `'visible'` in hidden tabs).
- `useScrollDirection`: starts from the scroll position at mount, ignores horizontal-only scrolls and keeps tracking the position while resizing.
- `useClipboard`: ignores results of stale writes after `reset()` or a newer `copy()`.
- `useClickOutside`: ignores events while `document.body` is absent.
- `normalizeRadialValue` (`useRadialMove`): rounds to the nearest step instead of up.
