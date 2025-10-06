/** show/hide LayerPanel + toggle layer visibility through DesignArea */
import { useCallback, useState } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function useLayerPanel() {
  const { designAreaRef } = useCustomiserCtx();
  const [showLayerPanel, setShowLayerPanel] = useState(false);

  const toggleLayerVisible = useCallback((id) => {
    if (id.startsWith("text-")) {
      const originalId = parseInt(id.replace("text-", ""), 10);
      designAreaRef.current?.toggleTextVisibility?.(originalId);
    } else if (id.startsWith("image-")) {
      const originalId = parseInt(id.replace("image-", ""), 10);
      designAreaRef.current?.toggleImageVisibility?.(originalId);
    }
  }, [designAreaRef]);

  return { showLayerPanel, setShowLayerPanel, toggleLayerVisible };
}