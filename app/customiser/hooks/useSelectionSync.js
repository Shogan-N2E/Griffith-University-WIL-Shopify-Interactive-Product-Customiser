import { useCallback } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function useSelectionSync() {
  const { setSelectedLayerId } = useCustomiserCtx();

  const handleSelectionChange = useCallback((selection) => {
    if (!selection) {
      setSelectedLayerId(null);
      return;
    }
    const { type, id } = selection;
    if (type === "text")  setSelectedLayerId(`text-${id}`);
    else if (type === "image") setSelectedLayerId(`image-${id}`);
    else setSelectedLayerId(null);
  }, [setSelectedLayerId]);

  return { handleSelectionChange };
}
