import { useLoaderData, useFetcher } from "@remix-run/react";
import { getProducts } from "../utils/PrismaFetch";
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

const domain = import.meta.env.VITE_SHOPIFY_APP_URL;
const newProductUrl = `https://admin.shopify.com/store/${domain.split(".")[0]}/products/new`;

export async function loader() {
  const products = await getProducts(); 


const seen = new Set();
const filtered = [];

for (const p of products) {
  const key = Math.floor(new Date(p.createdAt).getTime() / 1000); 
  if (!seen.has(key)) {
    seen.add(key);
    filtered.push(p);
  }
}

return { products: filtered };
}

export async function action({ request }) {
  await authenticate.admin(request);

  const formData = await request.formData();
  const actionType = formData.get("_action");

// Deletes an entry (and all others created in the same second)
if (actionType === "deleteProduct") {
  const id = Number(formData.get("id"));
  if (!id) return { success: false, error: "Missing id" };

  // Find the row to get its createdAt
  const base = await prisma.customisableProduct.findUnique({
    where: { id },
    select: { createdAt: true },
  });

  if (!base) return { success: false, error: "Not found" };

  // Compute the [start, end) window for that exact second
  const start = new Date(Math.floor(base.createdAt.getTime() / 1000) * 1000);
  const end = new Date(start.getTime() + 1000);

  // Delete everything created in that same second
  const result = await prisma.customisableProduct.deleteMany({
    where: { createdAt: { gte: start, lt: end } },
  });

  return { success: true, deleted: result.count };
}


  return { success: false };
}

function DeleteProductButton({ productId }) {
  const fetcher = useFetcher();
  const isThisSubmitting =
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
        disabled={isThisSubmitting}
      >
        {isThisSubmitting ? "Deleting..." : "Delete"}
      </Button>
    </fetcher.Form>
  );
}

export default function AdminApp() {
  const { products } = useLoaderData();

  return (
    <Page
      title="Customisable Products"
      primaryAction={{
        content: "Create Customisable Product",
        url: "/app/admin", 
      }}
      secondaryActions={[
        {
          content: "Add New Product",
          onAction: () => {
            window.open(newProductUrl, "_top");
          },
        },
      ]}
    >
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
                    {/* Preview */}
                    <Button url={`/app/customiser/${product.id}`}
                            onClick={(e) => e.stopPropagation()}>
                      Preview
                    </Button>

                    {/* Edit */}
                    <Button
                      url={`/app/admin?editId=${product.id}`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Edit
                    </Button>

                    {/* Delete */}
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
