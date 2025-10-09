/**
 * ShopifyFetch_Storefront.js
 * -----------------------------------------------------------------------------
 * PURPOSE
 *  Thin client for the Shopify Storefront GraphQL API used by the customiser.
 *  It provides:
 *    - fetchProduct(productId): get a full Product node by global ID
 *    - StorefrontFetch(query, variables?): low-level POST to Storefront API
 *    - fetchAddonVariantByTitle(title): resolve a single-variant add-on product
 *    - fetchAddons(): convenience to fetch both "ADD-ON: Text" and "ADD-ON: Image"
 *
 * ENVIRONMENT VARIABLES (build-time via Vite)
 *  - VITE_SHOPIFY_APP_URL
 *      Store domain (e.g. "mystore.myshopify.com"). Used to form the endpoint.
 *  - VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN
 *      Storefront API access token with public (unauthenticated) scope.
 *
 * INPUT / OUTPUT SHAPES
 *  - fetchProduct(productId: string) -> Promise<Product | null>
 *      productId must be a Shopify global ID (gid://shopify/Product/...).
 *      Returns the Product node, or throws on GraphQL errors / network failures.
 *
 *  - StorefrontFetch(query: string, variables?: object) -> Promise<{ data, errors? }>
 *      Posts the GraphQL document + variables to Storefront; throws on HTTP errors.
 *
 *  - fetchAddonVariantByTitle(title: string) -> Promise<{
 *      variantId: string, price: number, productId: string, title: string
 *    } | null>
 *      Looks up a product by exact title and returns its first variant summary.
 *
 *  - fetchAddons() -> Promise<{ text: ReturnType<typeof fetchAddonVariantByTitle>, image: same }>
 *      Parallel fetch for two known add-on product titles; always resolves, values
 *      may be null if a product/variant is missing or a request failed.
 *
 * ERROR HANDLING
 *  - HTTP errors (non-2xx) throw with status + response text.
 *  - GraphQL-level errors returned in `errors` cause fetchProduct to throw.
 *  - fetchAddonVariantByTitle catches and logs errors, returning null.
 *
 * NOTES
 *  - The endpoint uses the "unstable" API version to track latest features. Pin
 *    to a specific version (e.g., 2024-07) in production for stability.
 *  - For storefront search, the title query is quoted and single quotes escaped.
 *  - All prices are returned as strings by Shopify; this module parses to number
 *    where helpful (e.g., add-ons), but the Product payload is returned verbatim.
 */

// Helper function to send queries to the Shopify Storefront API
// Accepts a GraphQL query string and optional variables object.

// Load Shopify credentials from environment variables
// VITE_SHOPIFY_APP_URL → the store domain (e.g., "mystore.myshopify.com")
// VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN → Storefront API token
const domain = import.meta.env.VITE_SHOPIFY_APP_URL;
const token = import.meta.env.VITE_SHOPIFY_PUBLIC_ACCESS_TOKEN;

export default async function fetchProduct(productId) {
  // GraphQL document: fetch a Product node by global ID.
  // Includes lightweight product fields, images (first 50), and variants (first 250).
  const query = `
    query getProduct($id: ID!) {
      node(id: $id) {
        ... on Product {
          id
          title
          description
          handle
          images(first: 50) { edges { node { url } } }
          variants(first: 250) {
            edges {
              node {
                id
                title
                price { amount currencyCode }
                image { url }
                selectedOptions { name value }
                availableForSale
              }
            }
          }
        }
      }
    }
  `;
  // Execute request via the low-level fetcher
  const response = await StorefrontFetch(query, { id: productId });

  // Basic guards: missing payload or GraphQL errors
  if (!response) throw new Error("No response from StorefrontFetch");
  if (response.errors) throw new Error(response.errors.map(e => e.message).join(", "));

  // Return the Product node (could be null if the ID does not refer to a Product)
  return response.data.node;
}

export async function StorefrontFetch(query, variables = {}) {
  // Send POST request to Shopify Storefront GraphQL endpoint
  const response = await fetch(
    `https://${domain}/api/unstable/graphql.json`, // "unstable" → latest API version
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",             // ensure JSON encoding
        "X-Shopify-Storefront-Access-Token": token,     // authenticate request
      },
      body: JSON.stringify({ query, variables }),       // send query + variables
    }
  );

  // Handle HTTP-level errors early and attach raw response text for debugging
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Shopify API request failed: ${response.status} ${response.statusText}\n${text}`
    );
  }

  // Parse and return JSON (may contain `data` and/or `errors`)
  return response.json();
}

export async function fetchAddonVariantByTitle(title) {
  // Search for a product by exact title and return its first variant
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

  // Build a title:'...' query; escape any single quotes in the title
  const variables = { q: `title:'${title.replace(/'/g, "\\'")}'` };

  try {
    const res = await StorefrontFetch(query, variables);
    const node = res?.data?.products?.edges?.[0]?.node;
    const v = node?.variants?.edges?.[0]?.node;
    if (!node || !v) return null;

    // Return a compact summary structure useful for cart logic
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
 * Fetch both add-ons.
 * Resolves even if one/both lookups fail (null entries indicate missing data).
 */
export async function fetchAddons() {
  const [text, image] = await Promise.all([
    fetchAddonVariantByTitle("ADD-ON: Text"),
    fetchAddonVariantByTitle("ADD-ON: Image"),
  ]);
  return { text, image };
}
