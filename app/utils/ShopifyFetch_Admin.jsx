//Helper to send queries to the Shopify Admin API
export async function AdminFetch(query, variables = {}) {
  try {
    const res = await fetch('shopify:admin/api/2025-04/graphql.json', 
    {
      method: "POST",
      body: JSON.stringify({ query, variables }),
    });

    if (!res.ok) {
      throw new Error(`Network error: ${res.status} ${res.statusText}`);
    }

    const json = await res.json();

    if (json.errors) {
      console.error("Shopify GraphQL errors:", json.errors);
      throw new Error("Shopify GraphQL error — see console for details.");
    }

    return json;
  } catch (err) {
    console.error("Shopify fetch failed:", err);
    throw err;
  }
};