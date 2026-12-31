---
"bagon-hooks": patch
---

Synced with Mantine 9.9.3:

- use-toggle: `toggle(value)` and `toggle(current => value)` select an option directly, and `undefined` works as an option. TypeScript now needs `onClick={() => toggle()}` instead of `onClick={toggle}`.
- use-move: the last position is applied before `onScrubEnd`, and removing the target ends the drag.
- use-fullscreen: `fullscreen` resets when the element is removed or replaced.
- use-local-storage / use-session-storage: reset to the default when another tab removes the key.
- use-throttled-value: the first change is applied right away, and `0` and `-0` count as different values.
