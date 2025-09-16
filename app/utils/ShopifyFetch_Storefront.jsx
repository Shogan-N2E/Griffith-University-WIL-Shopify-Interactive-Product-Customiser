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