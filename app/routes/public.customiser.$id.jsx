import { useLoaderData } from "@remix-run/react";
import { getProductById } from "../designer/designer/utils/PrismaFetch";
import CustomiserApp from "../customiser/CustomiserApp";

export const headers = () => ({
  // public route CSP can allow storefront iframe
  "Content-Security-Policy":
    "frame-ancestors https://*.myshopify.com https://*.shopify.com 'self';",
});

export async function loader({ params }) {
  const prismaData = await getProductById(Number(params.id));
  return { prismaData };
}

export default function PublicCustomiserRoute() {
  const { prismaData } = useLoaderData();
  return <CustomiserApp prismaData={prismaData} />;
}