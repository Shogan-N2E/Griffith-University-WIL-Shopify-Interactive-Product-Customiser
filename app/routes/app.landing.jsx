
import { useLoaderData, Link } from "@remix-run/react";
import { getProducts } from "../utils/PrismaFetch";

export async function loader() {
  const products = await getProducts();
  return { products };
}

export default function Landing() {
  const { products } = useLoaderData();

  return (
    <div className="grid grid-cols-3 gap-6 p-8">
      {products.map((product) => (
        <Link to={`/app/customiser/${product.id}`} key={product.id}>
          <img
            src={product.imageUrl}
            alt={`Product ${product.id}`}
            className="w-64 h-64 object-cover rounded shadow hover:scale-105 transition"
          />
        </Link>
      ))}
    </div>
  );
}