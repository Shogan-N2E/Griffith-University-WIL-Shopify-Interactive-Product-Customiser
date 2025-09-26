import fs from "fs";
import path from "path";
import { json } from "@remix-run/node";

export const action = async ({ request }) => {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof Blob)) {
      return json({ success: false, error: "No file uploaded" });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const filename = `design-${Date.now()}.png`;
    const filepath = path.resolve("public", filename);
    fs.writeFileSync(filepath, buffer);

    return json({ success: true, url: `/${filename}` });
  } catch (err) {
    console.error(err);
    return json({ success: false, error: err.message });
  }
};