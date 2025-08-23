//Helper to send queries to the Shopify Admin API
export default async function StorefrontFetch(query, variables = {}) {

  const domain = import.meta.env.VITE_SHOPIFY_APP_URL;
  const token = import.meta.env.VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN;
  
  const response = await fetch(
    `https://${domain}/api/unstable/graphql.json`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Shopify-Storefront-Access-Token": token,
      },
      body: JSON.stringify({ query, variables}),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Shopify API request failed: ${response.status} ${response.statusText}\n${text}`
    );
  }

  return response.json();
}