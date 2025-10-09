/**
 * ToolbarZIndexActions
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Render two controls to adjust the z-order of the currently selected canvas
 *  element. It does not mutate state directly; it calls the callbacks provided
 *  by the parent.
 *
 * PROPS
 *  - selectedElement: { id: number|string, type: 'text'|'image' } | null
 *      The currently selected item. When null, buttons are disabled.
 *  - onBringToFront: (id: number|string, type: string) => void
 *      Invoked when the user requests to bring the selected element to front.
 *  - onSendToBack: (id: number|string, type: string) => void
 *      Invoked when the user requests to send the selected element to back.
 *
 * NOTES
 *  - This component is a thin UI wrapper; all z-index logic lives in design area hooks.
 *  - Buttons are disabled if no element is selected to prevent no-op calls.
 */

const ToolbarZIndexActions = ({ selectedElement, onBringToFront, onSendToBack }) => {
  // Trigger parent handler to bring the selected element to the front
  const bringToFront = () => {
    // Guard: only act when an element is selected
    if (selectedElement) {
      onBringToFront(selectedElement.id, selectedElement.type);
    }
  };

  // Trigger parent handler to send the selected element to the back
  const sendToBack = () => {
    // Guard: only act when an element is selected
    if (selectedElement) {
      onSendToBack(selectedElement.id, selectedElement.type);
    }
  };

  return (
    <div className="toolbar-zindex-actions">
      {/* Disabled if there is no selection */}
      <button onClick={bringToFront} disabled={!selectedElement}>
        Bring to Front
      </button>

      {/* Disabled if there is no selection */}
      <button onClick={sendToBack} disabled={!selectedElement}>
        Send to Back
      </button>
    </div>
  );
};

export default ToolbarZIndexActions;
