import { json } from "@remix-run/node";
import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import svgToPdf from "svg-to-pdfkit";

export const action = async ({ request }) => {
  const { svg } = await request.json();

  const pdfFilename = `design-${Date.now()}.pdf`;
  const pdfPath = path.resolve("public", pdfFilename);

  const doc = new PDFDocument({ size: "A4" });
  const writeStream = fs.createWriteStream(pdfPath);
  doc.pipe(writeStream);

  svgToPdf(doc, svg, 0, 0, { assumePt: true });

  doc.end();

  await new Promise((resolve) => writeStream.on("finish", resolve));

  return json({ success: true, url: `/public/${pdfFilename}` });
};

