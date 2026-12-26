---
"bagon-hooks": patch
---

fix: `useViewportSize` shows the real size on load. Server-made pages were stuck at 0 until you resized. `useWindowScroll`, `useTextSelection` and `useHeadroom` get it right too.
