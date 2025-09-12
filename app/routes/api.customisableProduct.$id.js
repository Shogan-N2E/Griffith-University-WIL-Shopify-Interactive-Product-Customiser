import { json } from "@remix-run/node";
import { getCustomisableProduct } from "../models/customisableProduct.server";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Cache-Control": "public, max-age=60",
};

export async function loader({ params, request }) {
  // Handle OPTIONS if a preflight hits this route
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  const variantId = params.id;
  if (!variantId) {
    throw new Response("Missing variant id", { status: 400, headers: CORS_HEADERS });
  }

  const product = await getCustomisableProduct(variantId);
  console.log("product:", product);
  if (!product) {
    throw new Response("Not found", { status: 400 });
  }

  // Only using first angle & first design area for now
  const angle = product.angles?.[0];
  const designArea = angle?.designAreas?.[0];

  if (!angle || !designArea) {
    return new Response("No angle or design area found", { status: 404, headers: CORS_HEADERS });
  }

  const { x, y, w, h } = designArea;

  return json(
    {
      imageUrl: angle.imageUrl,
      designAreaX: x,
      designAreaY: y,
      designAreaW: w,
      designAreaH: h,
    },
    { headers: CORS_HEADERS }
  );
}
