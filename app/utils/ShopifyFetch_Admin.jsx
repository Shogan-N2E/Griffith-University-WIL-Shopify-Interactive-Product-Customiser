// Helper function to send queries to the Shopify Admin API
// Accepts a GraphQL query string and optional variables object.
export async function AdminFetch(query, variables = {}) {
  try {
    const res = await fetch('shopify:admin/api/2025-04/graphql.json', 
    {
      method: "POST", 
      body: JSON.stringify({ query, variables }), // send query + variables
    });

    // Handle errors gracefully

    // Returns errors connecting to the Admin API
    if (!res.ok) {
      throw new Error(`Network error: ${res.status} ${res.statusText}`);
    }

    // Parse JSON response from Shopify.
    const json = await res.json();

    //Returns any rejections errors from the Admin API
    if (json.errors) {
      console.error("Shopify GraphQL errors:", json.errors);
      throw new Error("Shopify GraphQL error — see console for details.");
    }

    // Return parsed response.
    return json;

    //Catches any program breaking errors
  } catch (err) {
    console.error("Shopify fetch failed:", err);
    throw err;
  }
};