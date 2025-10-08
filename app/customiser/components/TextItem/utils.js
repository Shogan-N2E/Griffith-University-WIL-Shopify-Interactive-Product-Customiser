export const getTextAnchor = (align) => {
  switch (align) {
    case "left": return "start";
    case "center": return "middle";
    case "right": return "end";
    case "justify": return "start";
    default: return "middle";
  }
};

export const getTextX = (bbox, posX, align) => {
  if (!bbox || !bbox.width) return posX;
  switch (align) {
    case "left": return posX - bbox.width / 2;
    case "center": return posX;
    case "right": return posX + bbox.width / 2;
    default: return posX;
  }
};

export const getEditBoxX = (bbox, posX) => posX - (bbox?.width || 0) / 2 - 4;

