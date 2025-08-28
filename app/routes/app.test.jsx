import { useState } from "react";
import { Button } from "@shopify/polaris";
import { authenticate } from "../shopify.server";

import SelectionToolAdmin from "../utils/SelectionToolAdmin";
import Canvas from "../utils/Canvas";
import DesignArea from "../utils/DesignArea";

export const loader = async ({ request }) => {
  // enforces authentication
  await authenticate.admin(request);

  return null;
};


export default function Test() {

  const [texts, setTexts] = useState([
    { id: 1, x: 150, y: 150, text: "hello world", isEditing: false },
  ]);

  const addTextBox = () => {
    setTexts((items) => [
      ...items,
      {
        id: Date.now(),
        x: 200,
        y: 200,
        text: "New Text",
        isEditing: false,
      },
    ]);
  };

  const deleteAllText = () => {
    console.log("Deleting all text boxes");
    setTexts([]);  // Set texts to an empty array
  };

  // Handle deleting a specific text box
  const deleteText = (id) => {
    console.log("Deleting text box with id:", id);
    setTexts((prevTexts) => prevTexts.filter(text => text.id !== id));
  };

  const coords = { x: 0, y: 0, width: 800, height: 600 };

  return (
    <>
      <Button onClick={addTextBox}>Add Text Box</Button>
      <Button destructive onClick={deleteAllText}>Delete All Text Boxes</Button>
      <div style={{ position: "relative", width: "800px", height: "600px" }}>
        <Canvas 
          texts={texts} 
          setTexts={setTexts} 
          deleteText={deleteText}
          coords={coords} 
        />
      </div>
    </>
  );
}
