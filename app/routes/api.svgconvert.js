import fs from "fs";
import path from "path";
import { json } from "@remix-run/node";

export const action = async ({ request }) => {
  try {
    const url = new URL(request.url);
    const explicitName = url.searchParams.get("filename");
    const filename =
      explicitName && explicitName.endsWith(".png")
        ? explicitName
        : `design-${Date.now()}.png`;

    const arrayBuffer = await request.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      return json({ success: false, error: "Empty PNG body" });
    }

    const buffer = Buffer.from(arrayBuffer);
    const filepath = path.resolve("public", filename);
    fs.writeFileSync(filepath, buffer);

    return json({ success: true, url: `/${filename}` });
  } catch (err) {
    console.error(err);
    return json({ success: false, error: err.message });
  }
};
