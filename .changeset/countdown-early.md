---
"bagon-hooks": patch
---

fix: `useCountdown` never ends early. A busy page could finish it up to half a tick too soon. Now it waits for the real end.
