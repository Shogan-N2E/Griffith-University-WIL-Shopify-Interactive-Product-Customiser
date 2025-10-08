// hooks/useGlobalPointerListeners.js
import { useEffect } from "react";

/** Adds global mousemove/mouseup listeners while `active` is true. */
export default function useGlobalPointerListeners(active, onMove, onUp, deps = []) {
  useEffect(() => {
    if (!active) return;

    const handleMove = (e) => onMove?.(e);
    const handleUp = (e) => onUp?.(e);

    document.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseup", handleUp);
    return () => {
      document.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseup", handleUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, ...deps]);
}
