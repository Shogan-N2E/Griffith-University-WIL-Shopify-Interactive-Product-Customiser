import { useState } from "react";
import { Modal, Button } from "@shopify/polaris";

import SelectionToolAdmin from "./SelectionToolAdmin";

export default function ImagePopup({ src, alt, onSelectBox, initialBox }) {
  const [active, setActive] = useState(false);

  const handleOpen = () => setActive(true);
  const handleClose = () => setActive(false);

  const handleSelectBox = (box) => {
    console.log("Box selected:", box);

    // box.shape will be "rectangle" or "ellipse" or "star"
    if (onSelectBox) {
      onSelectBox(box);
    }
  };

  return (
    <>
      <img
        src={src}
        alt={alt}
        style={{ maxWidth: "100px", cursor: "pointer" }}
        onClick={handleOpen}
      />

      <Modal
        open={active}
        onClose={handleClose}
        title={alt}
        primaryAction={{
          content: "Close",
          onAction: handleClose,
        }}
      >
        <Modal.Section>
          <SelectionToolAdmin
            imageSrc={src}
            onSelectBox={handleSelectBox}
            initialBox={initialBox}
          />
        </Modal.Section>
      </Modal>
    </>
  );
}

