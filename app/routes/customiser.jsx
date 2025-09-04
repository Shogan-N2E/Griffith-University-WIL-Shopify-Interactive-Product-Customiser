import { useEffect, useState } from "react";

export default function Customiser() {
  const [shopifyId, setShopifyId] = useState(null);
  const [APP_URL, setAppUrl] = useState(null);
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [error, setError] = useState("");


  useEffect(() => {
    // Only run in the browser
    if (typeof window === "undefined") return;

    const urlParams = new URLSearchParams(window.location.search);
    const id = urlParams.get("productId");
    const appUrl = urlParams.get("appUrl");

    console.log(id);
    console.log(appUrl);

    if (!id) {
      setError("No product ID provided");
      return;
    }

    setShopifyId(id);
    setAppUrl(appUrl);

    let cancelled = false;

    async function loadProduct() {
      try {
        const res = await fetch(`${appUrl}/api/customisableProduct/${id}`);
        if (!res.ok) {
          if (!cancelled) setError("No customisable product found.");
          return;
        }
        const data = await res.json();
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
      {/* Insert your customiser UI here */}
    </div>
  );
}

