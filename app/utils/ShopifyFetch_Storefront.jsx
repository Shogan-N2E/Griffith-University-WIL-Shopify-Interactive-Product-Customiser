// Helper function to send queries to the Shopify Storefront API
// Accepts a GraphQL query string and optional variables object.
export default async function StorefrontFetch(query, variables = {}) {
  
  // Load Shopify credentials from environment variables
  // VITE_SHOPIFY_APP_URL → the store domain (e.g., "mystore.myshopify.com")
  // VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN → Storefront API token
  const domain = import.meta.env.VITE_SHOPIFY_APP_URL;
  const token = import.meta.env.VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN;
  
  // Send POST request to Shopify Storefront GraphQL endpoint
  const response = await fetch(
    `https://${domain}/api/unstable/graphql.json`, // "unstable" → latest API version
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json", // ensure JSON encoding
        "X-Shopify-Storefront-Access-Token": token, // authenticate request
      },
      body: JSON.stringify({ query, variables }), // send query + variables
    }
  );

  // Handle errors gracefully
  if (!response.ok) {
    // Capture raw response text for debugging
    const text = await response.text();
    throw new Error(
      `Shopify API request failed: ${response.status} ${response.statusText}\n${text}`
    );
  }

  // Parse and return JSON response from Shopify
  return response.json();
}

export async function fetchAddonVariantByTitle(title) {
  const query = `
    query addonByTitle($q: String!) {
      products(first: 1, query: $q) {
        edges {
          node {
            id
            title
            variants(first: 1) {
              edges {
                node {
                  id
                  title
                  price { amount currencyCode }
                }
              }
            }
          }
        }
      }
    }
  `;

  const variables = { q: `title:'${title.replace(/'/g, "\\'")}'` };

  try {
    const res = await StorefrontFetch(query, variables);
    const node = res?.data?.products?.edges?.[0]?.node;
    const v = node?.variants?.edges?.[0]?.node;
    if (!node || !v) return null;

    return {
      variantId: v.id,
      price: parseFloat(v?.price?.amount ?? "0"),
      productId: node.id,
      title: node.title,
    };
  } catch (e) {
    console.error("fetchAddonVariantByTitle failed:", e);
    return null;
  }
}

/**
 * Convenience: fetch both add-ons.
 */
export async function fetchAddons() {
  const [text, image] = await Promise.all([
    fetchAddonVariantByTitle("ADD-ON: Text"),
    fetchAddonVariantByTitle("ADD-ON: Image"),
  ]);
  return { text, image };
}