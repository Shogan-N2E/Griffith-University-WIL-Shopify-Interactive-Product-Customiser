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

  const shopifyId = params.shopifyId;
  if (!shopifyId) {
    throw new Response("Missing product id", { status: 400, headers: CORS_HEADERS });
  }

  const product = await getCustomisableProduct(shopifyId);
  console.log("product:", product);
  if (!product) {
    throw new Response("Not found", { status: 400 });
  }

  const { designAreaX, designAreaY, designAreaW, designAreaH } = product;

  return json({ designAreaX, designAreaY, designAreaW, designAreaH }, { headers: CORS_HEADERS });
}
