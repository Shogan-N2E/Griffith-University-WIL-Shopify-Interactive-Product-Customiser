import { Canvg } from "canvg";

async function blobToDataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

async function urlToDataURL(url) {
  const res = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const blob = await res.blob();
  return blobToDataURL(blob);
}

async function inlineExternalImages(svgEl) {
  const clone = svgEl.cloneNode(true);
  const XLINK = "http://www.w3.org/1999/xlink";
  const images = clone.querySelectorAll("image");
  const jobs = [];
  images.forEach((img) => {
    const href =
      img.getAttributeNS(XLINK, "href") ||
      img.getAttribute("href") ||
      img.getAttribute("xlink:href");
    if (!href || href.startsWith("data:")) return;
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
 */
export default async function handleExport(designAreaRef, opts = {}) {
  const {
    scale = 4,
    uploadToServer = false,
    filename = `design-${Date.now()}.png`,
  } = opts;

  if (!designAreaRef?.current?.getSVG) {
    throw new Error("DesignArea ref is missing getSVG()");
  }

  const svgElement = designAreaRef.current.getSVG();
  const { width: baseW, height: baseH } = resolveSVGSize(svgElement);

  const s = Number.isFinite(Number(scale)) ? Number(scale) : 4;
  const cw = Math.max(1, Math.floor(baseW * s));
  const ch = Math.max(1, Math.floor(baseH * s));

  const inlinedSVG = await inlineExternalImages(svgElement);
  let svgString = new XMLSerializer().serializeToString(inlinedSVG);

  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;

  const ctx = canvas.getContext("2d");

  // Match <svg> size to canvas so Canvg paints at full res
  svgString = svgString.replace(
    /<svg([^>]+)width="([^"]+)"([^>]+)height="([^"]+)"([^>]*)>/,
    `<svg$1width="${cw}"$3height="${ch}"$5>`
  );

  const v = await Canvg.fromString(ctx, svgString, {
    ignoreMouse: true,
    ignoreAnimation: true,
  });
  await v.render();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Failed to generate PNG");

  if (!uploadToServer) return { blob };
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
