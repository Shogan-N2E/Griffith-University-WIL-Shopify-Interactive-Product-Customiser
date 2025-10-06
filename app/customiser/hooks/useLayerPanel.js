/**
 * useLayerPanel.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Manage the visibility of the LayerPanel and provide toggles that instruct
 *  DesignArea to show/hide individual text/image items by id.
 *
 * API
 *  - showLayerPanel / setShowLayerPanel: local UI state for the sidebar.
 *  - toggleLayerVisible(id: "text-<n>" | "image-<n>"): forwards to DesignArea.
 */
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