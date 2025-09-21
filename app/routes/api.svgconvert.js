import { createCanvas } from "canvas";
import { Canvg } from "canvg";
import { JSDOM } from "jsdom";
import fs from "fs";
import path from "path";
import { json } from "@remix-run/node";

export const action = async ({ request }) => {
  try {
    const { svg, widthPx, heightPx } = await request.json();

    const scale = 4; // high-DPI
    const canvasWidth = widthPx * scale;
    const canvasHeight = heightPx * scale;

    const canvas = createCanvas(canvasWidth, canvasHeight);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);

    const dom = new JSDOM();
    const { DOMParser } = dom.window;

    const v = await Canvg.fromString(ctx, svg, { DOMParser });
    await v.render();

    const imgBuffer = canvas.toBuffer("image/png");

    const filename = `design-${Date.now()}.png`;
    const filepath = path.resolve("public", filename);
    fs.writeFileSync(filepath, imgBuffer);

    return json({ success: true, url: `/${filename}` });
  } catch (err) {
    console.error("Error generating file:", err);
    return json({ success: false, error: err.message }, { status: 500 });
  }
};

