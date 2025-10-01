// app/routes/api.customiser.lookup.jsx
import { json } from "@remix-run/node";
import prisma from "../db.server";

// Lightweight CORS for simple GET
function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Vary": "Origin",
    "Cache-Control": "public, max-age=60",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  };
}

export async function loader({ request }) {
  if (request.method !== "GET") {
    return new Response("Method Not Allowed", { status: 405, headers: corsHeaders(request) });
  }

  const url = new URL(request.url);
  const variantId = url.searchParams.get("variantId");
  if (!variantId) {
    return json({ ok: false, error: "Missing variantId" }, { status: 400, headers: corsHeaders(request) });
  }

  try {
    const row = await prisma.customisableProduct.findUnique({
      where: { variantId },
      select: { id: true, variantId: true, productId: true, itemName: true },
    });

    if (!row) {
      return json({ ok: true, found: false }, { headers: corsHeaders(request) });
    }

    return json(
      { ok: true, found: true, id: row.id, variantId: row.variantId, productId: row.productId, name: row.itemName },
      { headers: corsHeaders(request) }
    );
  } catch (e) {
    console.error(e);
    return json({ ok: false, error: "Server error" }, { status: 500, headers: corsHeaders(request) });
  }
}
