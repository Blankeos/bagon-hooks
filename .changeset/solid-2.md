---
"bagon-hooks": minor
---

feat: every hook now works with Solid 2. Drop them into your `solid-js` 2 and `@solidjs/web` app. Still on Solid 1? Stay on `bagon-hooks@0.0`.

- A value you just set shows up after the tick. Call `flush()` if you need it right away.
- `useLocalStorageStore` and `useSessionStorageStore` setters take a function: `setUser((draft) => { draft.name = 'Bo'; })`.
