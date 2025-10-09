/**
 * Toolbar.jsx
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Compact, icon-only action bar for canvas editing: revert, undo/redo, zoom,
 *  delete, z-index reordering, flipping, and duplicate.
 *
 * ACCESSIBILITY
 *  - Each button exposes an aria-label via the `label` prop.
 *  - Tooltips are purely visual and appear on hover (using Tailwind classes).
 */

import {
  Undo2,
  Redo2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Trash,
  BringToFront,
  SendToBack,
  FlipHorizontal,
  FlipVertical,
  Copy,
} from "lucide-react";

/**
 * ToolbarButton
 * Small wrapper for a circular icon button with a hover tooltip.
 *
 * Props:
 *  - icon: React component from lucide-react (e.g., Undo2)
 *  - label: string for aria-label and tooltip text
 *  - onClick: () => void
 *  - disabled?: boolean (default false) renders a non-interactive, dimmed state
 */
function ToolbarButton({ icon: Icon, label, onClick, disabled = false }) {
  return (
    <div className="relative flex flex-col items-center group">
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className={`flex items-center justify-center rounded-full transition-all duration-150 hover:bg-purple-50 hover:scale-105 focus:outline-none ${
          disabled ? "opacity-40 cursor-not-allowed hover:scale-100 hover:bg-transparent" : ""
        }`}
        aria-label={label}
      >
        <Icon className="w-7 h-7 text-gray-700 hover:text-purple-600" />
      </button>

      {/* Tooltip (shows on :hover via group-hover) */}
      <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 text-sm bg-white text-black rounded-xl px-3 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50 shadow-lg border border-gray-200 font-bold">
        {label}
      </span>
    </div>
  );
}

/** Thin vertical divider used to visually group related actions. */
function Divider() {
  return <div className="h-6 w-px bg-gray-300 mx-2" />;
}

/**
 * Toolbar (default export)
 * Stateless presentational component; all behavior is provided via props.
 * The height is fixed to keep layout stable across view changes.
 */
export default function Toolbar({
  onRevert,
  onUndo,
  onRedo,
  onZoomIn,
  onZoomOut,
  onDelete,
  onBringForward,
  onSendBackward,
  onFlipHorizontal,
  onFlipVertical,
  onDuplicate,
  disableUndo,
  disableRedo,
  disableLayerActions,
}) {
  return (
    <div
      className="z-10 bg-white border-b border-gray-200 px-4 py-0.5 flex items-center min-h-0 w-full"
      style={{ height: 40 }}
    >
      <div className="flex w-full items-center justify-between gap-4">
        {/* Spacer keeps first tooltip centered on narrow widths */}
        <div className="w-3 flex-shrink-0" />

        {/* Revert to initial (guarded by selection availability) */}
        <ToolbarButton icon={RotateCcw} label="Revert" onClick={onRevert} disabled={disableLayerActions} />

        <Divider />

        {/* Undo / Redo */}
        <ToolbarButton icon={Undo2} label="Undo" onClick={onUndo} disabled={disableUndo} />
        <ToolbarButton icon={Redo2} label="Redo" onClick={onRedo} disabled={disableRedo} />

        <Divider />

        {/* Zoom controls (not selection-dependent) */}
        <ToolbarButton icon={ZoomIn} label="Zoom In" onClick={onZoomIn} />
        <ToolbarButton icon={ZoomOut} label="Zoom Out" onClick={onZoomOut} />

        <Divider />

        {/* Delete selected layer */}
        <ToolbarButton icon={Trash} label="Delete" onClick={onDelete} disabled={disableLayerActions} />

        <Divider />

        {/* Z-index ordering (require a selection) */}
        <ToolbarButton icon={BringToFront} label="Forward" onClick={onBringForward} disabled={disableLayerActions} />
        <ToolbarButton icon={SendToBack} label="Backward" onClick={onSendBackward} disabled={disableLayerActions} />

        <Divider />

        {/* Flip + Duplicate (require a selection) */}
        <ToolbarButton icon={FlipHorizontal} label="Flip H" onClick={onFlipHorizontal} disabled={disableLayerActions} />
        <ToolbarButton icon={FlipVertical} label="Flip V" onClick={onFlipVertical} disabled={disableLayerActions} />
        <ToolbarButton icon={Copy} label="Duplicate" onClick={onDuplicate} disabled={disableLayerActions} />

        {/* Right-side spacer for symmetric padding */}
        <div className="w-3 flex-shrink-0" />
      </div>
    </div>
  );
}
