/**
 * Simple wrappers for undo/redo toolbar actions.
 *
 * PURPOSE
 * ----------------------------------------------------------------------------
 *  Provide defensive invocations for `undo` and `redo` callbacks coming from
 *  the history hook. These helpers check that the provided prop is a function
 *  before calling it and catch runtime errors to avoid breaking the UI.
 *
 * PARAMS
 * ----------------------------------------------------------------------------
 *  - undo: Function        A callback that reverts the most recent change.
 *  - redo: Function        A callback that reapplies the last reverted change.
 *
 * NOTES
 * ----------------------------------------------------------------------------
 *  - No state is mutated here; these are thin wrappers around the callbacks.
 *  - Errors are logged to console to assist debugging without crashing.
 */

// Simple wrappers for undo/redo toolbar actions
export function handleToolbarUndo({ undo }) {
  // Only invoke if a valid function is passed
  if (typeof undo === 'function') {
    try {
      undo();
    } catch (e) {
      // Guard against unexpected runtime failures inside the history layer
      console.error('Undo failed', e);
    }
  }
}

export function handleToolbarRedo({ redo }) {
  // Only invoke if a valid function is passed
  if (typeof redo === 'function') {
    try {
      redo();
    } catch (e) {
      // Guard against unexpected runtime failures inside the history layer
      console.error('Redo failed', e);
    }
  }
}
