/**
 * app/customiser/utils/handleExport.js
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Rasterise the on-screen DesignArea SVG (with its current clipping/masks)
 *  into a PNG image. Optionally uploads the PNG to the app’s server.
 *
 * RESPONSIBILITIES
 *  - Resolve a live <svg> element from DesignArea via designAreaRef.getSVG().
 *  - Inline any external <image href="..."> resources as data: URLs to avoid
 *    CORS tainting and to ensure correct rendering in headless contexts.
 *  - Determine output dimensions based on the SVG’s sized bounds and a `scale`
 *    multiplier; render via Canvg to a canvas; export to Blob.
 *  - Optionally POST the Blob to `/api/svgconvert?filename=...` for storage.
 *
 * INPUTS
 *  - designAreaRef: React.RefObject<{ getSVG(): SVGElement | null }>
 *      The imperative API exposed by <DesignArea/>. getSVG() must return the
 *      *actual* SVG that matches the visual state (including clipPaths).
 *  - opts?: {
 *      scale?: number            // Canvas scale factor (default: 4)
 *      uploadToServer?: boolean  // When true, POST PNG to /api/svgconvert
 *      filename?: string         // Used on upload (default: "design-<ts>.png")
 *    }
 *
 * OUTPUTS
 *  - If uploadToServer === false:
 *      Promise<{ blob: Blob }>
 *  - If uploadToServer === true and server returns success:
 *      Promise<{ url: string }>
 *
 * ERROR HANDLING
 *  - Throws when the DesignArea ref is missing getSVG().
 *  - Throws if PNG Blob generation fails.
 *  - Upload path throws on non-OK server responses or unsuccessful JSON payload.
 *
 * NOTES
 *  - Canvg is instructed to ignore mouse/animation for deterministic output.
 *  - The function rewrites the <svg> width/height attributes to match the
 *    target canvas dimensions so vector → raster scaling is crisp.
 *  - External image inlining attempts to preserve xlink:href/href for maximal
 *    compatibility across SVG parsers.
 */

import { Canvg } from "canvg";

/**
 * Convert a Blob to a data: URL.
 * Used to inline external images as data URIs inside the cloned SVG.
 */
async function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

/**
 * Fetch a remote URL (CORS permitted) and return a data: URL string.
 */
async function urlToDataURL(url) {
  const res = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const blob = await res.blob();
  return blobToDataURL(blob);
}

/**
 * Clone an SVG element and inline any <image> nodes whose hrefs point to
 * external resources by replacing their href with a data: URL.
 * This avoids CORS tainting during canvas draw operations.
 */
async function inlineExternalImages(svgEl) {
  const clone = svgEl.cloneNode(true);
  const XLINK = "http://www.w3.org/1999/xlink";
  const images = clone.querySelectorAll("image");
  const jobs = [];

  images.forEach((img) => {
    // Read href from xlink:href | href | legacy xlink attr
    const href =
      img.getAttributeNS(XLINK, "href") ||
      img.getAttribute("href") ||
      img.getAttribute("xlink:href");

    // Skip if already inlined (data:) or missing
    if (!href || href.startsWith("data:")) return;

    // Inline asynchronously; tolerate failures (warn only)
    jobs.push(
      (async () => {
        try {
          const dataUrl = await urlToDataURL(href);
          img.setAttributeNS(XLINK, "href", dataUrl);
          img.setAttribute("href", dataUrl);
          img.removeAttribute("crossorigin");
        } catch (e) {
          console.warn("Failed to inline image:", href, e);
        }
      })()
    );
  });

  if (jobs.length) await Promise.all(jobs);
  return clone;
}

/**
 * Best-effort size resolution for an <svg> node.
 * Prefers width/height attributes, then viewBox, then client/bounding size.
 */
function resolveSVGSize(svgEl) {
  const vb = svgEl.viewBox && svgEl.viewBox.baseVal;

  const attrW =
    (svgEl.width && svgEl.width.baseVal && svgEl.width.baseVal.value) ||
    parseFloat(svgEl.getAttribute("width"));
  const attrH =
    (svgEl.height && svgEl.height.baseVal && svgEl.height.baseVal.value) ||
    parseFloat(svgEl.getAttribute("height"));

  let w = attrW || (vb && vb.width) || svgEl.clientWidth || 0;
  let h = attrH || (vb && vb.height) || svgEl.clientHeight || 0;

  if (!w || !h) {
    const rect = svgEl.getBoundingClientRect();
    w = w || rect.width || 0;
    h = h || rect.height || 0;
  }

  return { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) };
}

/**
 * Export the current DesignArea SVG to PNG.
 * Usage: await handleExport(designAreaRef, { scale:4, uploadToServer:true, filename:"my.png" })
 *
 * - Reads the live SVG from `designAreaRef.current.getSVG()`
 * - Inlines external images
 * - Renders via Canvg at (width*scale)×(height*scale)
 * - Returns a Blob or uploads it to /api/svgconvert
 */
export default async function handleExport(designAreaRef, opts = {}) {
  const {
    scale = 4,                     // raster scale multiplier (higher = larger PNG)
    uploadToServer = false,        // whether to POST PNG to server endpoint
    filename = `design-${Date.now()}.png`, // used when uploadToServer === true
  } = opts;

  // Guard the required imperative API
  if (!designAreaRef?.current?.getSVG) {
    throw new Error("DesignArea ref is missing getSVG()");
  }

  // Resolve SVG element + base size
  const svgElement = designAreaRef.current.getSVG();
  const { width: baseW, height: baseH } = resolveSVGSize(svgElement);

  // Compute canvas output size
  const s = Number.isFinite(Number(scale)) ? Number(scale) : 4;
  const cw = Math.max(1, Math.floor(baseW * s));
  const ch = Math.max(1, Math.floor(baseH * s));

  // Clone SVG and inline external images to avoid CORS
  const inlinedSVG = await inlineExternalImages(svgElement);
  let svgString = new XMLSerializer().serializeToString(inlinedSVG);

  // Prepare canvas at target resolution
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;

  const ctx = canvas.getContext("2d");

  // Ensure <svg> declares width/height equal to canvas size so Canvg paints sharply
  svgString = svgString.replace(
    /<svg([^>]+)width="([^"]+)"([^>]+)height="([^"]+)"([^>]*)>/,
    `<svg$1width="${cw}"$3height="${ch}"$5>`
  );

  // Render SVG → Canvas using Canvg
  const v = await Canvg.fromString(ctx, svgString, {
    ignoreMouse: true,
    ignoreAnimation: true,
  });
  await v.render();

  // Canvas → PNG Blob
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Failed to generate PNG");

  // If no upload requested, return the Blob directly
  if (!uploadToServer) return { blob };

  // Upload PNG to server for storage/URL
  const response = await fetch(
    `/api/svgconvert?filename=${encodeURIComponent(filename)}`,
    {
      method: "POST",
      headers: { "Content-Type": "image/png" },
      body: blob,
    }
  );
  const data = await response.json();
  if (!data?.success) throw new Error(data?.error || "Upload failed");
  return { url: data.url };
}
