import { createCanvas } from "canvas";
import { Canvg } from "canvg";
import { JSDOM } from "jsdom";
import PDFDocument from "pdfkit";
import fs from "fs";
import path from "path";
import { json } from "@remix-run/node";

export const action = async ({ request }) => {

  const { svg, widthPx, heightPx } = await request.json();

  const scale = 3.125; // default print scale
  const designWidth = widthPx * scale;
  const designHeight = heightPx * scale;

  const canvas = createCanvas(designWidth, designHeight);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  // Create a JSDOM instance for DOMParser
  const dom = new JSDOM();
  const { DOMParser } = dom.window;

  // Pass DOMParser to Canvg
  const v = await Canvg.fromString(ctx, svg, { DOMParser });
  await v.render();

  const imgBuffer = canvas.toBuffer("image/png");

  const pdfFilename = `design-${Date.now()}.pdf`;
  const pdfPath = path.resolve("public", pdfFilename);
  const doc = new PDFDocument({ size: [widthPx, heightPx], margin: 0 });
  const writeStream = fs.createWriteStream(pdfPath);
  doc.pipe(writeStream);

  doc.image(imgBuffer, 0, 0, { width: widthPx, height: heightPx });
  doc.end();
  await new Promise((resolve) => writeStream.on("finish", resolve));

  return json({ success: true, url: `/${pdfFilename}` });
};

