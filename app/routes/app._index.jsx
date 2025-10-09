import { useLoaderData, useFetcher } from "@remix-run/react";
import { getProducts } from "../designer/utils/PrismaFetch";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";

import {
  Page,
  Layout,
  Button,
  ResourceList,
  ResourceItem,
  Thumbnail,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";

// LOADER: Generate Shopify new product URL
const domain = import.meta.env.VITE_SHOPIFY_APP_URL;
const newProductUrl = `https://admin.shopify.com/store/${domain.split(".")[0]}/products/new`;

// Fetch products and filter duplicates by creation timestamp (per second)
export async function loader() {
  const products = await getProducts();
  const seenTimestamps = new Set();
  const filteredProducts = products.filter((product) => {
    const timestampSec = Math.floor(new Date(product.createdAt).getTime() / 1000);
    if (seenTimestamps.has(timestampSec)) return false;
    seenTimestamps.add(timestampSec);
    return true;
  });

  return { products: filteredProducts };
}

// ACTION: Handle admin actions (delete product)
export async function action({ request }) {
  await authenticate.admin(request);

  const formData = await request.formData();
  const actionType = formData.get("_action");

  if (actionType === "deleteProduct") {
    const id = Number(formData.get("id"));
    if (!id) return { success: false, error: "Missing product ID" };

    const product = await prisma.customisableProduct.findUnique({
      where: { id },
      select: { createdAt: true },
    });

    if (!product) return { success: false, error: "Product not found" };

    const start = new Date(Math.floor(product.createdAt.getTime() / 1000) * 1000);
    const end = new Date(start.getTime() + 1000);

    const result = await prisma.customisableProduct.deleteMany({
      where: { createdAt: { gte: start, lt: end } },
    });

    return { success: true, deleted: result.count };
  }

  return { success: false };
}

function DeleteProductButton({ productId }) {
  const fetcher = useFetcher();
  const isSubmitting =
    fetcher.state === "submitting" &&
    fetcher.submission?.formData.get("id") === String(productId);

  return (
    <fetcher.Form method="post" onClick={(e) => e.stopPropagation()}>
      <input type="hidden" name="_action" value="deleteProduct" />
      <input type="hidden" name="id" value={productId} />
      <Button
        destructive
        variant="plain"
        tone="critical"
        submit
        disabled={isSubmitting}
      >
        {isSubmitting ? "Deleting..." : "Delete"}
      </Button>
    </fetcher.Form>
  );
}

// MAIN COMPONENT
export default function AdminApp() {
  const { products } = useLoaderData();

  return (
    <Page

      title="Customisable Products"
      primaryAction={{
        content: "Create Customisable Product",
        url: "/app/designer",
      }}
      secondaryActions={[
        {
          content: "Add New Product",
          onAction: () => window.open(newProductUrl, "_top"),
        },
      ]}
    >
      <TitleBar title="Interactive Product Customiser Admin Interface" />

      <Layout>
        <Layout.Section>
          <ResourceList
            resourceName={{ singular: "product", plural: "products" }}
            items={products}
            renderItem={(product) => {
              return (
                <ResourceItem
                  id={product.id}
                  url={`/app/customiser/${product.id}`}
                  media={
                    <Thumbnail
                      source={product.imageUrl}
                      alt={product.itemName}
                      size="large"
                    />
                  }
                >
                  <h3 className="mb-2 font-semibold">{product.itemName}</h3>
                  <div className="flex justify-between w-full">
                    <div className="flex gap-2">
                      <Button url={`/app/customiser/${product.id}`} onClick={(e) => e.stopPropagation()}>
                        Preview
                      </Button>
                      <Button
                        url={`/app/designer?editId=${product.id}`} onClick={(e) => e.stopPropagation()}>
                        Edit
                      </Button>
                    </div>
                    <DeleteProductButton productId={product.id} />
                  </div>
                </ResourceItem>
              );
            }}
          />
        </Layout.Section>
      </Layout>
    </Page>
  );
}