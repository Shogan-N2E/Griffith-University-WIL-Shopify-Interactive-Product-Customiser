import { json } from "@remix-run/node";
import fs from "fs";
import path from "path";
import PDFDocument from "pdfkit";
import svgToPdf from "svg-to-pdfkit";

// Handles POST requests to convert an incoming SVG into a downloadable PDF
export const action = async ({ request }) => {
    // Extract raw SVG string from the request body
  const { svg } = await request.json();

  // Generate a unique filename for the PDF and resolve the output path
  const pdfFilename = `design-${Date.now()}.pdf`;
  const pdfPath = path.resolve("public", pdfFilename);

  // Create a new A4-sized PDF document and pipe output to a writable file stream
  const doc = new PDFDocument({ size: "A4" });
  const writeStream = fs.createWriteStream(pdfPath);
  doc.pipe(writeStream);

  /*
  * Render the SVG into the PDF at coordinates (0,0)
  * `assumePt: true` ensures SVG units are treated as points (PDF units)
  */
  svgToPdf(doc, svg, 0, 0, { assumePt: true });

  // Finalize the PDF and close the document stream
  doc.end();

  // Wait until the file stream finishes writing before responding
  await new Promise((resolve) => writeStream.on("finish", resolve));

  // Return a JSON response with the public URL of the generated PDF
  return json({ success: true, url: `/public/${pdfFilename}` });
};

