# bagon-hooks

## 0.0.11

### Patch Changes

- [#13](https://github.com/Blankeos/bagon-hooks/pull/13) [`d6e9382`](https://github.com/Blankeos/bagon-hooks/commit/d6e9382473e6067de107884b6d719199677524cf) Thanks [@Blankeos](https://github.com/Blankeos)! - Sync with Mantine 9.8.1: `useHotkeys` normalizes physical key codes case-insensitively (only strips the leading `Key`), and `useScroller` updates its controls when the scroll content resizes.

- [#14](https://github.com/Blankeos/bagon-hooks/pull/14) [`f4b9788`](https://github.com/Blankeos/bagon-hooks/commit/f4b9788f92ab5aae52f88bd5e22ee1b71ec0619e) Thanks [@Blankeos](https://github.com/Blankeos)! - Sync with Mantine 9.8.2 and 9.8.3 hook fixes.

  - `useSplitter`: `getHandleProps({ index, disabled })` disables a single handle (`aria-disabled`, `tabIndex={-1}`, `data-index`, `data-disabled`); disabling or removing the handle being dragged ends the drag. Double-click reset now works in Solid (`onDblClick`; the previous `onDoubleClick` prop never fired).
  - `useFocusWithin`: `focused` starts `true` when the target already contains focus, and resets when the target is removed or the ref is cleared.
  - `useDocumentVisibility`: reports the real visibility state on mount (it stayed `'visible'` in hidden tabs).
  - `useScrollDirection`: starts from the scroll position at mount, ignores horizontal-only scrolls and keeps tracking the position while resizing.
  - `useClipboard`: ignores results of stale writes after `reset()` or a newer `copy()`.
  - `useClickOutside`: ignores events while `document.body` is absent.
  - `normalizeRadialValue` (`useRadialMove`): rounds to the nearest step instead of up.

## 0.0.10

### Patch Changes

- [#10](https://github.com/Blankeos/bagon-hooks/pull/10) [`2a1153e`](https://github.com/Blankeos/bagon-hooks/commit/2a1153e6efc10b1e6c220904d9d9152fd21ab7af) Thanks [@Blankeos](https://github.com/Blankeos)! - Port Mantine 9.8.0 hooks.

  - New `useActiveElement({ deep, triggerOnRemoval })` returning an accessor of the focused element.
  - New `useBrowserLanguage()` and `usePreferredLanguages()` returning accessors that follow `languagechange`.

## 0.0.9

### Patch Changes

- [#8](https://github.com/Blankeos/bagon-hooks/pull/8) [`ff17c0a`](https://github.com/Blankeos/bagon-hooks/commit/ff17c0a8cea4ef70f23b24d27b9ec87a1f751e3f) Thanks [@Blankeos](https://github.com/Blankeos)! - Port upstream Mantine 9.7.5 hook drift.

  **Breaking (minor bump while on 0.0.x)**

  - `useRovingIndex` now follows Mantine's API: `useRovingIndex({ total, orientation, loop, dir, columns, activateOnFocus, focusedIndex, initialIndex, onFocusChange, isItemDisabled })` returning `{ getItemProps({ index }), focusedIndex (accessor), setFocusedIndex }`. The old `(index, setIndex, options)` signature, `getElementProps`, `getElementRef` and `onKeyDown` are removed.
  - `useScroller` now follows Mantine's API: `canScrollStart` / `canScrollEnd` / `isDragging` accessors, `scrollStart` / `scrollEnd`, `dragHandlers`, `scrollAmount` / `draggable` / `onScrollStateChange`. `scrollTo` / `scrollToTop` / `scrollToBottom` and `behavior` are kept.
  - `useTimeout` now spreads `start(...args)` into the callback (it previously passed a single array).
  - `useDebouncedCallback` accepts `number | { delay, flushOnUnmount, leading, maxWait }` and the returned function has `.flush()`, `.cancel()` and `.isPending()`.

  **Fixes / additions**

  - `useMask`: guard non-string `e.key`, apply `transform` to the initial value, re-apply own value from raw, `#` token regex.
  - `useFocusTrap`: sequence-based Tab scoping, nested traps, ignores default-prevented Tab.
  - `useHotkeys`: per-item option defaults, `usePhysicalKeys`, key-name normalization and `[plus]`.
  - `useClickOutside`: `enabled` and `capture` args, handler receives the event.
  - `useOrientation`: `defaultAngle`, `defaultType`, `getInitialValueInEffect`; listener cleanup fixed.
  - `useValidatedState`: `initialValidationState` arg.
  - `useLocalStorage` / `useSessionStorage` / `useLocalStorageStore`: `key` may be an accessor and resets to default when nothing is stored.
  - `useCollapse` / `useHorizontalCollapse`: stale-frame guard, zero-size fallback, fixed collapsed-state detection.
  - `useScrollSpy`: `getNode()` re-resolves detached headings.
  - `useFetch`, `useTimeout`, `useHash`, `useLongPress`, `useMove` (`touchcancel`), `useFocusWithin`, `useClipboard`, `useScrollIntoView`, `useThrottledCallback`, `useDebouncedSignal`, `useIntersection`, `useMediaQuery`: small upstream bug fixes.

## 0.0.8

### Patch Changes

- [`2e2343f`](https://github.com/Blankeos/bagon-hooks/commit/2e2343f9992be81915d6a67c263202f7d9da040e) Thanks [@Blankeos](https://github.com/Blankeos)! - feat(use-debounced-value): add flush handler, leading option, and onMount guard

## 0.0.7

### Patch Changes

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useCollapse hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useDrag hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useEventListener hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useFetch hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useFileDialog hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useFloatingWindow hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useFocusReturn hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useFocusTrap hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useFocusWithin hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useHeadroom hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useHorizontalCollapse hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useListState hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Fix useLocalStorage same-tab custom event listener

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useLongPress hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useMap hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useMask hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useMutationObserver hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add usePageLeave hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add usePagination hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add usePrevious hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useQueue hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useRadialMove hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useReducedMotion hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useRovingIndex hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useScrollDirection hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useScrollIntoView hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useScrollSpy hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useScroller hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useSelection hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useSessionStorage and useSessionStorageStore hooks

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useSet hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useSplitter hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useStateHistory hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useTextSelection hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useThrottledCallback hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useThrottledState hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useThrottledValue hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useValidatedState hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useViewportSize hook

- [`d3c0de4`](https://github.com/Blankeos/bagon-hooks/commit/d3c0de4a48d44605350af402ad3fcd8c1d768232) Thanks [@Blankeos](https://github.com/Blankeos)! - Add useWindowScroll hook

## 0.0.6

### Patch Changes

- fae4bf5: feat: added use-uncontrolled.

## 0.0.5

### Patch Changes

- a5fe747: feat: Added use-timeout.
- a5fe747: feat: Added use-disclosure-data (an alternative to use-disclosure for data-driven disclosures).
- a5fe747: feat: Improvements for use-disclosure (set so it can be used in onOpenChange).
- a5fe747: Added use-interval.

## 0.0.4

### Patch Changes

- 6e8a251: feat: Added use-debounced-signal.
- c757cd8: feat: Added use-in-viewport.
- 6e8a251: feat: Added use-document-title.
- 6e8a251: feat: Added use-did-update.
- 6e8a251: feat: Added use-debounced-callback.
- 6e8a251: feat: Added use-local-storage-store (improvement for SolidJS specifically).
- 6e8a251: feat: Added use-fullscreen.
- 6e8a251: feat: Added use-hash.
- 6e8a251: feat: Added use-orientation.
- c757cd8: feat: Added use-input-state.
- 6e8a251: feat: Added use-color-scheme.
- 6e8a251: feat: Added use-debounced-value.
- c757cd8: feat: Added use-intersection.
- 6e8a251: feat: Added use-media-query.
- 6e8a251: feat: Added use-id.
- 6e8a251: feat: Added use-keyboard.
- 6e8a251: feat: Added use-move.
- c757cd8: feat: Added use-disclosure.
- c757cd8: feat: Added use-document-visibility.
- 6e8a251: feat: Added use-clipboard.
- 6e8a251: feat: Added use-mouse.

## 0.0.3

### Patch Changes

- feat: Improved use-favicon (added more ways to set it).
- feat: Added use-counter.
- feat: Added use-eye-dropper (with improvements).

## 0.0.2

### Patch Changes

- docs: Finished many examples for each hooks + code examples.
- feat: Added use-resize-observer & use-element-size.
- feat: Added use-favicon.
- feat: Added use-network.
- feat: Added use-mounted.
- feat: Added use-local-storage.
- fix: get-os to work in onMount (for SSR).
- feat: Added use-toggle.
- feat: Added use-idle.

## 0.0.1

### Patch Changes

- feat: Added use-hover.
- feat: Added use-os.
- feat: Added use-click-outside.
- chore: Changed formatting.
- feat: Initial commit + added a use-hotkeys hook.
