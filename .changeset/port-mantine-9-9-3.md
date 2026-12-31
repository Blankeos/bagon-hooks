---
"bagon-hooks": patch
---

Synced with Mantine 9.9.3:

- use-move: the last position is applied before `onScrubEnd`, and replacing the target ends the drag.
- use-fullscreen: `fullscreen` resets when the element is removed or replaced.
- use-local-storage / use-session-storage: reset to the default when another tab removes the key.
