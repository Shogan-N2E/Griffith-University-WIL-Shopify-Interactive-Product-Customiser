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
  //-----Local states-----
  const [active, setActive] = useState(false); // Modal is open or closed

  //Opens the modal by setting `active` to true
  const handleOpen = () => setActive(true);

  // Closes the modal by setting `active` to false
  const handleClose = () => setActive(false);

  //-----Render-----
  return (
    <>
      {/*Thumbnail*/}
      <img
        src={src}
        alt={alt}
        style={{ maxWidth: "100px", cursor: "pointer" }}
        onClick={handleOpen}
      />

    {/* Opens model window and runs the selection box script*/}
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

