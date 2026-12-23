---
"bagon-hooks": patch
---

fix: `useCountdown` stops when it's gone. If `onTick` removes the countdown, no extra tick fires. Safe to close a dialog from inside it.
