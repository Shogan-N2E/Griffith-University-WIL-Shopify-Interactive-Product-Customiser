/**
 * Keeps imageDims in sync with the rendered base image size and window resize.
 */
import { useEffect } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

export default function useImageDims() {
  const { imgRef, setImageDims } = useCustomiserCtx();

  useEffect(() => {
    const update = () => {
      const img = imgRef.current;
      if (!img) return;
      const width = img.clientWidth;
      const height = img.clientHeight;
      if (width && height) setImageDims({ width, height });
    };

    update();
    window.addEventListener("resize", update);

    let ro;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(update);
      if (imgRef.current) ro.observe(imgRef.current);
    }

    return () => {
      window.removeEventListener("resize", update);
      if (ro && imgRef.current) ro.unobserve(imgRef.current);
    };
  }, [imgRef, setImageDims]);
}