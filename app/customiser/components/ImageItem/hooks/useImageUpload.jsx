import { useRef } from "react";

function useImageUpload() {
  const fileInputRef = useRef(null);

  const triggerImageUpload = () => fileInputRef.current?.click();

  const createFileInput = (onImageAdd) => (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      style={{ display: "none" }}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith("image/")) {
          alert("Only image files can be uploaded.");
          return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
          const dataURL = event.target.result;
          const img = new Image();
          img.onload = () => {
            let w = img.width, h = img.height;
            const max = 200;
            if (w > max || h > max) {
              const r = Math.min(max / w, max / h);
              w *= r; h *= r;
            }
            onImageAdd?.({
              id: Date.now(),
              src: dataURL,
              x: 50, y: 50,
              width: w, height: h,
              rotation: 0,
              visible: true,
            });
          };
          img.src = dataURL;
        };
        reader.readAsDataURL(file);

        // allow picking the same file again
        e.target.value = "";
      }}
    />
  );

  return { triggerImageUpload, createFileInput };
}


export default useImageUpload; // default export
