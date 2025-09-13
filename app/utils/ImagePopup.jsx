import { useState } from "react";
import { Modal, Button } from "@shopify/polaris";

import SelectionToolAdmin from "./SelectionToolAdmin";

export default function ImagePopup({ src, alt, onSelectBox, initialBox }) {
  const [active, setActive] = useState(false);

  const handleOpen = () => setActive(true);
  const handleClose = () => setActive(false);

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
            onSelectBox={onSelectBox}
            initialBox={initialBox}
          />
        </Modal.Section>
      </Modal>
    </>
  );
}

