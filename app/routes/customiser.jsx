import { useEffect, useState } from "react";

//import Customiser from "./app.customiser";

export const loader = async ({ request }) => {
  const res = new Response();
  res.headers.set(
    "Content-Security-Policy",
    "frame-ancestors 'self' https://*.myshopify.com"
  );
  return res;
}

export default function CustomiserEntry() {
  const [variantId, setVariantId] = useState(null);
  const [appUrl, setAppUrl] = useState(null);
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [error, setError] = useState("");


  console.log("top level");
  useEffect(() => {
    // Only run in the browser
    if (typeof window === "undefined") return;

    const urlParams = new URLSearchParams(window.location.search);
    const variantId = urlParams.get("id");
    const appUrl = urlParams.get("appUrl");

    console.log(variantId);
    console.log(appUrl);

    if (!variantId) {
      setError("No variant ID provided");
      return;
    }

    setVariantId(variantId);
    setAppUrl(appUrl);

    let cancelled = false;

    console.log("here");

    async function loadProduct() {
      try {
        const res = await fetch(`${appUrl}/api/customisableProduct/${variantId}`);
        if (!res.ok) {
          if (!cancelled) setError("No customisable product found.");
          return;
        }
        console.log("res:", res);
        const data = await res.json();
        console.log("data:", data);
        if (!cancelled) setCustomisableProduct(data);
      } catch (e) {
        if (!cancelled) setError("Failed to load customiser config.");
      }
    }

    loadProduct();

    return () => { cancelled = true; };
  }, []);

  if (error) return <div>{error}</div>;
  if (!customisableProduct) return <div>Loading customiser...</div>;

  return (
    <div>
      <h1>Product Customiser</h1>
      <pre>{JSON.stringify(customisableProduct, null, 2)}</pre>
      {/* Insert customiser UI here */}

    {/*<Customiser customisableProduct={customisableProduct} />*/}
    </div>
  );
}
