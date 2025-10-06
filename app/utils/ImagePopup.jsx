import { useState } from "react";
import { Modal, Button } from "@shopify/polaris";

import SelectionToolAdmin from "./SelectionToolAdmin";


/*
* Functional component that displays an image thumbnai
* when clicked, opens a modal containing a selection tool.
* Props:
* src: the source URL of the image
* alt: alternative text for accessibility
* onSelectBox: callback for when a box is selected in the selection tool
* initialBox: optional starting state for the selection box
*/


export default function ImagePopup({ src, alt, onSelectBox, initialBox }) {
  const [isOpen, setIsOpen] = useState(false);
  const handleOpen = () => setIsOpen(true);
  const handleClose = () => setIsOpen(false);

  return (
    <>
      {/*Thumbnail*/}
      <img
        src={src}
        alt={alt}
        style={{ maxWidth: "100px", cursor: "pointer" }}
        onClick={handleOpen}
      />

    {/* Opens modal window and runs the selection box script*/}
      <Modal
        open={isOpen}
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

