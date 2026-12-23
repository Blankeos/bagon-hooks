/**
 * Calls `onRemoved` once `node` has left the page. Solid doesn't call a ref again when its
 * element goes away, and code running in a ref has no owner to clean up with.
 * Returns a function that stops watching.
 */
export function watchRemoval(node: Node, onRemoved: () => void): () => void {
  if (typeof MutationObserver === 'undefined') {
    return () => {};
  }

  const observer = new MutationObserver(() => {
    if (!node.isConnected) {
      observer.disconnect();
      onRemoved();
    }
  });

  // An observer doesn't see through shadow roots, so watch every root up to the document
  let root: Node | null = node.getRootNode();
  while (root) {
    observer.observe(root, { childList: true, subtree: true });
    root = root instanceof ShadowRoot ? root.host.getRootNode() : null;
  }

  return () => observer.disconnect();
}
