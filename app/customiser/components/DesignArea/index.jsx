import { forwardRef, useImperativeHandle, useId, useRef } from "react";
import TextItem from "../TextItem";
import { ImageItem } from "../ImageItem"
import ClipMask from "./parts/ClipMask";
import useDesignAreaState from "./useDesignAreaState";

function buildDrawList(texts, images) {
  const list = [
    ...texts.map((t, idx) => ({ type: "text", idx, data: t })),
    ...images.map((i, idx) => ({ type: "image", idx: texts.length + idx, data: i })),
  ];
  return list.sort((a, b) => {
    const za = a.data.z ?? a.idx;
    const zb = b.data.z ?? b.idx;
    return za - zb;
  });
}

const DesignArea = forwardRef(function DesignArea(
  {
    coords,
    texts: externalTexts = [],
    images: externalImages = [],
    onTextsChange,
    onImagesChange,
    onSelectionChange,
    clipShape = null,
    showClipOutline = false,
  },
  ref
) {
  const { x, y, width, height } = coords;
  const svgRef = useRef(null);
  const rid = useId?.() || `clip-${Math.random().toString(36).slice(2)}`;
  const clipId = `${rid}-mask`;

  const {
    // state
    texts, images,
    selectedTextId, selectedImageId,

    // text ops
    addText, updateText, updateTextStyle, updateTextRotation,
    updateTextPosition, finishEditing, toggleTextVisibility, deleteText,

    // image ops
    addImage, updateImagePosition, updateImageSize, updateImageRotation,
    toggleImageVisibility, deleteImage,

    // selection + z
    setSelectedTextId, setSelectedImageId,
    selectTextFromLayer, selectImageFromLayer, clearSelection,
    bringToFront, sendToBack,

    // replace
    replaceState,
  } = useDesignAreaState({
    coords,
    externalTexts,
    externalImages,
    onTextsChange,
    onImagesChange,
    onSelectionChange,
  });

  // Expose the same imperative API you had before
  useImperativeHandle(ref, () => ({
    addText,
    getSVG: () => svgRef.current,

    toggleTextVisibility,
    deleteText,
    updateTextStyle,
    texts,

    addImage,
    toggleImageVisibility,
    deleteImage,
    images,

    updateImageSize,
    updateImageRotation,

    setSelectedImageId,
    setSelectedTextId,

    selectTextFromLayer,
    selectImageFromLayer,

    clearSelection,
    replaceState,

    bringToFront,
    sendToBack,
  }));

  const drawList = buildDrawList(texts, images);

  const handleCanvasClick = () => {
    clearSelection();
    onSelectionChange && onSelectionChange(null);
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      xmlnsXlink="http://www.w3.org/1999/xlink"
      ref={svgRef}
      id="design-svg"
      width={width}
      height={height}
      viewBox={`${x} ${y} ${width} ${height}`}
      onClick={handleCanvasClick}
    >
      <ClipMask
        width={width}
        height={height}
        clipShape={clipShape}
        showClipOutline={showClipOutline}
        clipId={clipId}
      />

      <g clipPath={clipShape ? `url(#${clipId})` : undefined}>
        {drawList.map(({ type, data }) => {
          if (!data.visible) return null;

          if (type === "text") {
            const {
              id, x, y, text, isEditing,
              fontSize = 18, font = "Comic Neue",
              isBold = false, isItalic = false, isUnderline = false, isStrikethrough = false,
              rotation = 0, textAlign = "left", color = "#000000",
              isCurved = false, curveType = "Arch Up", curveIntensity = 0,
              flipX = false, flipY = false, width: tw, height: th,
            } = data;

            const sx = flipX ? -1 : 1;
            const sy = flipY ? -1 : 1;
            const pivotX = tw != null ? x + tw / 2 : x;
            const pivotY = th != null ? y + th / 2 : y;
            const flipTransform =
              sx === 1 && sy === 1
                ? undefined
                : `translate(${pivotX},${pivotY}) scale(${sx},${sy}) translate(${-pivotX},${-pivotY})`;

            return (
              <g
                key={`text-${id}`}
                transform={flipTransform}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedTextId(id);
                  setSelectedImageId(null);
                  onSelectionChange && onSelectionChange({ type: "text", id });
                }}
              >
                <TextItem
                  svgRef={svgRef}
                  id={id}
                  x={x}
                  y={y}
                  initialText={text}
                  font={font}
                  fontSize={fontSize}
                  isBold={isBold}
                  isItalic={isItalic}
                  isUnderline={isUnderline}
                  isStrikethrough={isStrikethrough}
                  rotation={rotation}
                  textAlign={textAlign}
                  color={color}
                  isCurved={isCurved}
                  curveType={curveType}
                  curveIntensity={curveIntensity}
                  isSelected={selectedTextId === id}
                  isEditing={isEditing}
                  onChange={(newText) => updateText(id, newText)}
                  onEditComplete={() => finishEditing(id)}
                  onPositionChange={(pos) => updateTextPosition(id, pos)}
                  onRotationChange={(rot) => updateTextRotation(id, rot)}
                  onFontSizeChange={(fs) => updateTextStyle(id, { fontSize: fs })}
                  onSelect={(textId) => {
                    setSelectedTextId(textId);
                    setSelectedImageId(null);
                    onSelectionChange && onSelectionChange({ type: "text", id: textId });
                  }}
                />
              </g>
            );
          }

          const {
            id, x, y, src, width: iw, height: ih,
            rotation = 0, flipX = false, flipY = false
          } = data;

          const sx = flipX ? -1 : 1;
          const sy = flipY ? -1 : 1;
          const pivotX = x + (iw ?? 0) / 2;
          const pivotY = y + (ih ?? 0) / 2;
          const flipTransform =
            sx === 1 && sy === 1
              ? undefined
              : `translate(${pivotX},${pivotY}) scale(${sx},${sy}) translate(${-pivotX},${-pivotY})`;

          return (
            <g
              key={`image-${id}`}
              transform={flipTransform}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedImageId(id);
                setSelectedTextId(null);
                onSelectionChange && onSelectionChange({ type: "image", id });
              }}
            >
                <ImageItem
                    svgRef={svgRef}
                    id={id}
                    x={x}
                    y={y}
                    src={src}
                    width={iw}
                    height={ih}
                    rotation={rotation}
                    visible={true}
                    isSelected={selectedImageId === id}
                    onPositionChange={updateImagePosition}
                    onSizeChange={updateImageSize}
                    onRotationChange={updateImageRotation}
                    onSelect={() => {
                        setSelectedImageId(id);
                        setSelectedTextId(null);
                        onSelectionChange && onSelectionChange({ type: "image", id });
                    }}
                />
            </g>
          );
        })}
      </g>
    </svg>
  );
});

export default DesignArea;
