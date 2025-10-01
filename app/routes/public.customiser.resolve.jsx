// app/routes/public.customiser.resolve.jsx
import { json, redirect } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import prisma from "../db.server";

const CSP = {
  "Content-Security-Policy":
    "frame-ancestors https://*.myshopify.com https://*.shopify.com 'self';",
};

export const headers = () => CSP;

export async function loader({ request }) {
  const url = new URL(request.url);
  const variantId = url.searchParams.get("variantId");
  const embed = url.searchParams.get("embed");
  const bypass = url.searchParams.get("ngrok-skip-browser-warning");

  // If no variantId provided, just show the friendly page
  if (!variantId) {
    return json(
      {
        found: false,
        message:
          "No customisations available for this product or combination of options.",
        embed: !!embed,
      },
      { headers: CSP }
    );
  }

  // Look up the mapping
  const row = await prisma.customisableProduct.findUnique({
    where: { variantId },
    select: { id: true },
  });

  if (row) {
    // build redirect URL to the real customiser
    const qs = new URLSearchParams();
    if (embed) qs.set("embed", "1");
    if (bypass) qs.set("ngrok-skip-browser-warning", bypass);

    throw redirect(
      `/public/customiser/${row.id}${qs.toString() ? `?${qs}` : ""}`,
      { headers: CSP }
    );
  }

  // Not found → render friendly fallback
  return json(
    {
      found: false,
      message:
        "No customisations available for this product or combination of options.",
      embed: !!embed,
    },
    { headers: CSP }
  );
}

export default function ResolvePage() {
  const data = useLoaderData();

  // If this component renders, we're in the "not found" path
  const onClose = () => {
    try {
      // your embed.js listens for this and closes the modal
      window.parent?.postMessage("close-customiser", "*");
    } catch {}
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        fontFamily:
          "-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif",
        background: "#fff",
      }}
    >
      <div
        style={{
          maxWidth: 520,
          width: "92%",
          textAlign: "center",
          border: "1px solid #e5e7eb",
          borderRadius: 16,
          padding: "32px 24px",
          boxShadow: "0 10px 30px rgba(0,0,0,.06)",
        }}
      >
        <div
          style={{
            fontSize: 18,
            fontWeight: 700,
            color: "#111827",
            marginBottom: 8,
          }}
        >
          Customiser Unavailable
        </div>
        <div style={{ color: "#374151", fontSize: 16, lineHeight: 1.45 }}>
          {data?.message ??
            "No customisations available for this product or combination of options."}
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            marginTop: 24,
            height: 44,
            padding: "0 18px",
            borderRadius: 9999,
            border: "2px solid #111827",
            background: "#111827",
            color: "#fff",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          OK
        </button>
      </div>
    </div>
  );
}
