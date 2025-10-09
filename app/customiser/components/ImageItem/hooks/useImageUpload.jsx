// useImageUpload.jsx
// ----------------------------------------------------------------------------
// PURPOSE
//  Provide a tiny, reusable image-upload flow for the canvas:
//   - Renders a hidden <input type="file"> (via createFileInput).
//   - Exposes triggerImageUpload() to programmatically open the picker.
//   - When a file is chosen, reads it as a data URL, loads it in an <img>
//     to get intrinsic dimensions, then calls the provided onImageAdd(image)
//     with a ready-to-insert ImageItem.
//
// USAGE
//  const { triggerImageUpload, createFileInput } = useImageUpload();
//  ...
//  {createFileInput((image) => designAreaRef.current?.addImage?.(image))}
//  <Button onClick={triggerImageUpload}>Upload image</Button>
//
// NOTES
//  - We reset <input>.value after each selection so the same file can be chosen
//    again without the change event being swallowed by the browser.
//  - The initial position/size is intentionally conservative; callers can
//    re-center or auto-fit after insertion if desired.

import { useRef } from "react";

export default function useImageUpload() {
  // Hidden file input handle
  const fileInputRef = useRef(null);

  // Open the system file picker
  const triggerImageUpload = () => fileInputRef.current?.click();

  // Render the hidden file input; caller supplies the onImageAdd callback
  const createFileInput = (onImageAdd) => (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      style={{ display: "none" }}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Read the image as a data URL so we can display it immediately
        const reader = new FileReader();
        reader.onload = () => {
          const dataURL = reader.result;

          // Create a throwaway <img> to discover natural dimensions
          const img = new Image();
          img.onload = () => {
            const naturalW = img.naturalWidth || img.width || 0;
            const naturalH = img.naturalHeight || img.height || 0;

            // Pick a sensible initial size; keep aspect ratio
            // (200px wide baseline; clamp height proportionally)
            const targetW = Math.max(40, Math.min(600, 200));
            const aspect = naturalW > 0 ? naturalH / naturalW : 1;
            const targetH = Math.round(targetW * aspect);

            // Construct the canvas image object expected by DesignArea
            // (position near the top-left; callers can re-center later)
            onImageAdd?.({
              id: Date.now(),     // simple unique-ish id
              src: dataURL,       // inline data URL; can be swapped for CDN later
              x: 20,
              y: 20,
              width: targetW,
              height: targetH,
              rotation: 0,
              visible: true,
              flipX: false,
              flipY: false,
            });
          };

          img.src = dataURL;
        };


        reader.readAsDataURL(file);

        // Allow selecting the same file again later
        e.target.value = "";
      }}
    />
  );

  return { triggerImageUpload, createFileInput };
}
