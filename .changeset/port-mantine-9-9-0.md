---
'bagon-hooks': patch
---

Sync with Mantine 9.9.0 hooks.

- New `useCountdown`: headless countdown to a `targetDate` or from a `countStart` duration, with `start` / `stop` / `reset`, `formatted` segments and drift-free ticks. `targetDate`, `countStart` and `interval` accept accessors.
- New `useTilt`: normalized `roll` / `tilt` from the pointer over an element (or the whole window), or from device orientation on mobile. `trackWindow` and `resetOnLeave` accept accessors.
- `normalizeRadialValue` (`useRadialMove`): rounds to `0` when 360 is the nearest step on the circle (e.g. `359` with step `7`).
