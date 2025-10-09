/**
 * useGlobalPointerListeners
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Convenience React hook to attach/detach global pointer listeners for
 *  drag/resize/rotate flows. While `active` is true, it listens on `document`
 *  for mousemove and mouseup, forwarding events to the provided callbacks.
 *
 * USAGE
 *  useGlobalPointerListeners(
 *    dragging,
 *    (e) => { /* handle move *\/ },
 *    (e) => { /* handle up / finish *\/ },
 *    [dep1, dep2] // additional effect deps that should rebind handlers
 *  );
 *
 * LIFECYCLE
 *  - Adds listeners when `active` becomes true.
 *  - Cleans them up on unmount or when `active` becomes false / deps change.
 */
import { useEffect } from "react";

export default function useGlobalPointerListeners(active, onMove, onUp, deps = []) {
  useEffect(() => {
    if (!active) return; // No-op when inactive; nothing to bind.

    // Inline wrappers keep reference identity stable for removeEventListener.
    const handleMove = (e) => onMove?.(e);
    const handleUp = (e) => onUp?.(e);

    // Bind at the document level so drags continue outside the canvas element.
    document.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseup", handleUp);

    // Always remove listeners when deactivated or effect re-runs.
    return () => {
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseup", handleUp);
    };
  }, [active, ...deps]);
}
