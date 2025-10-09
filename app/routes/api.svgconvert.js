/**
 * api.svgconvert.js
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Accept a PNG image (binary request body) and persist it to the app's
 *  `public/` folder, returning a JSON payload with the public URL.
 *
 * ROUTE SHAPE
 *  - Method: POST
 *  - Query params:
 *      • filename (optional): desired output filename. If provided and ends
 *        with ".png", it will be used; otherwise a timestamped name is used.
 *  - Body: raw PNG bytes (Content-Type: image/png)
 *
 * RESPONSE (JSON)
 *  { success: true,  url: "/<filename>.png" } on success
 *  { success: false, error: "<message>" }     on failure
 *
 * SECURITY / OPS NOTES
 *  - This implementation writes directly to `public/`. Ensure the deployment
 *    environment allows writing to that path (most serverless targets will not).
 *  - `filename` is taken from query string and used as-is if it ends with ".png".
 *    If this route is exposed publicly, consider sanitizing/whitelisting the
 *    filename to avoid collisions or traversal attempts.
 *  - No authentication/authorization is enforced here; add guards upstream
 *    if only trusted clients should be able to write files.
 */

import fs from "fs";
import path from "path";
import { json } from "@remix-run/node";

export const action = async ({ request }) => {
  try {
    // Derive the output filename
    const url = new URL(request.url);
    const explicitName = url.searchParams.get("filename");
    const filename =
      explicitName && explicitName.endsWith(".png")
        ? explicitName // NOTE: not sanitized; see security notes above.
        : `design-${Date.now()}.png`;

    // Read raw body (expected to be PNG bytes)
    const arrayBuffer = await request.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      return json({ success: false, error: "Empty PNG body" });
    }

    // Persist to disk under /public (change this when proper database is installed)
    const buffer = Buffer.from(arrayBuffer);
    const filepath = path.resolve("public", filename);
    fs.writeFileSync(filepath, buffer);

    // Return a URL relative to the site's root (served by static files)
    return json({ success: true, url: `/${filename}` });
  } catch (err) {
    // Log and surface a generic error message to the client
    console.error(err);
    return json({ success: false, error: err.message });
  }
};
