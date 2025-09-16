
import { useLoaderData, Link, Form } from "@remix-run/react";
import { getProducts } from "../utils/PrismaFetch";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

// Fetches all products from the prisma database before rendering the page
export async function loader() {
  const products = await getProducts();
  return { products };
}

// Deletes an entry from the prisma database.
export async function action({ request }) {
  // Ensure the request is authenticated as an admin
  await authenticate.admin(request);

  const formData = await request.formData();
  const actionType = formData.get("_action");

  // Handle product deletion
  if (actionType === "deleteProduct") {
    const productId = formData.get("productId");

    await prisma.CustomisableProduct.delete({
      where: { id: Number(productId) },
    });

    return { success: true, deleted: true };
  }

  // Return a fallback response if no action was matched
  return { success: false };
}

// Main component: Displays all products in a grid with options to view or delete
export default function Landing() {
  const { products } = useLoaderData();

  return (
<div className="grid grid-cols-3 gap-6 p-8">
  {products.map((product) => (
    <div key={product.id} className="relative group">
      {/* Clicking on product image navigates to the customiser page */}
      <Link to={`/app/customiser/${product.id}`}>
        <img
          src={product.imageUrl}
          alt={`Product ${product.id}`}
          className="w-64 h-64 object-cover rounded shadow hover:scale-105 transition"
        />
      </Link>
      {/* Display product name */}
      <h1>{product.itemName}</h1>

      {/* Delete button for removing the product */}
      <Form method="post" className="top-2">
        <input type="hidden" name="_action" value="deleteProduct" />
        <input type="hidden" name="productId" value={product.id} />
        <button
          type="submit"
          className="bg-red-600 text-white text-xs px-2 py-1 rounded hover:bg-red-700 shadow"
        >
          Delete
        </button>
      </Form>
    </div>
  ))}
</div>
  );
}