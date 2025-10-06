/**
 * useAllItems.js
 * ----------------------------------------------------------------------------
 * PURPOSE
 *  Build flat arrays of all text/image items across every angle, annotated
 *  with their originating angle index and user-facing view label. Used by
 *  InformationSidebar for summarised previews and ordering.
 *
 * OUTPUT
 *  { allTextItems: [...], allImageItems: [...] }
 *
 * NOTES
 *  - Relies on angleDesigns shape: { [angleIdx]: { texts: [], images: [] } }.
 */
import { useMemo } from "react";
import { useCustomiserCtx } from "../state/CustomiserProvider";

function labelForView(views, idx) { return views?.[idx] ?? `View ${Number(idx) + 1}`; }

export default function useAllItems() {
  const { angleDesigns, views } = useCustomiserCtx();

  const allTextItems = useMemo(() => {
    const out = [];
    Object.entries(angleDesigns || {}).forEach(([angleIdx, pack]) => {
      const i = Number(angleIdx);
      (pack?.texts ?? []).forEach((t) => {
        out.push({
          ...t,
          type: "text",
          angleIndex: i,
          view: labelForView(views, i),
          displayId: `angle-${i}-text-${t.id}`,
          name: t.text || "Text",
        });
      });
    });
    return out;
  }, [angleDesigns, views]);

  const allImageItems = useMemo(() => {
    const out = [];
    Object.entries(angleDesigns || {}).forEach(([angleIdx, pack]) => {
      const i = Number(angleIdx);
      (pack?.images ?? []).forEach((img) => {
        out.push({
          ...img,
          type: "image",
          angleIndex: i,
          view: labelForView(views, i),
          displayId: `angle-${i}-image-${img.id}`,
          name: "Image",
        });
      });
    });
    return out;
  }, [angleDesigns, views]);

  return { allTextItems, allImageItems };
}