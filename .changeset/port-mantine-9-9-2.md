---
"bagon-hooks": patch
---

Synced with Mantine 9.9.2:

- use-splitter: panes collapse and restore correctly with `redistribute`, and each pane remembers its own size.
- use-floating-window: changing options no longer breaks a drag, and a drag ends cleanly when the window is disabled or removed.
- use-mask: pasting or autofilling dynamic masks keeps every digit, and unused optional parts are hidden on blur.
- use-focus-trap: initial focus no longer steals focus back after you tab away, and `data-autofocus` works on the trap itself.
- use-fetch: respects the `signal` you pass in.
- use-local-storage / use-session-storage: reset to the default when another tab clears storage.
- use-set: `intersection` order matches the native `Set`.
- use-list-state: `index` is always defined in `apply` and `applyWhere` callbacks.
