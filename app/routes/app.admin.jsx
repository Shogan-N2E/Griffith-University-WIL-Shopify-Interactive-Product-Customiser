import { useState, useEffect } from "react";
import {
  Page,
  BlockStack,
  Layout,
  Card,
  Text,
  Button,
  Banner,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { useFetcher } from "@remix-run/react";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import ProductSelector from "../utils/ProductSelector";
import ImagePopup from "../utils/ImagePopup";

// Queries Shopify Storefront API for full product details
async function fetchProduct(productId) {
  const query = `
query getProductImages($id: ID!) {
  product(id: $id) {
    images(first: 250) {
      edges {
        node {
          id
          originalSrc
          altText
        }
      }
    }
  }
}
  `;

  try {
    const response = await StorefrontFetch(query, { id: productId });

    // Check if fetch failed or returned no data
    if (!response) {
      throw new Error("No response from StorefrontFetch");
    }

    // GraphQL might return an `errors` array
    if (response.errors) {
      console.error("GraphQL Errors:", response.errors);
      throw new Error(response.errors.map(e => e.message).join(", "));
    }

    // Check for userErrors from Shopify mutation
    const userErrors = response.data?.cartLinesAdd?.userErrors;
    if (userErrors && userErrors.length > 0) {
      console.error("Shopify User Errors:", userErrors);
      throw new Error(userErrors.map(e => e.message).join(", "));
    }

    // Return full product node from Shopify
    return response.data.node;

  } catch (error) {
    console.error("Fetch products failed:", error);
    throw error;
  }
}

//function extractId(gid) {
  //const id = gid.split("/").pop();
  //return id;
//}

//Ensures the request is authenticated with Shopify before rendering
export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return null;
};

// Sets design area dimensions based on shape selection.
function getDesignAreaCreate(selectionBox) {
  if (selectionBox.shape === "rectangle") {
    return {
      shape: "rectangle",
      x: selectionBox.x,
      y: selectionBox.y,
      w: selectionBox.width,
      h: selectionBox.height,
    };
  } else if (selectionBox.shape === "ellipse") {
    return {
      shape: "ellipse",
      cx: selectionBox.cx,
      cy: selectionBox.cy,
      rx: selectionBox.rx,
      ry: selectionBox.ry,
    };
  } else if (selectionBox.shape === "star") {
    return {
      shape: "star",
      cx: selectionBox.cx,
      cy: selectionBox.cy,
      rOuter: selectionBox.rOuter,
      rInner: selectionBox.rInner,
      points: selectionBox.points,
    };
  }
}

function getDesignAreaUpdate(selectionBox) {
  return getDesignAreaCreate(selectionBox);
}

//Handles saving/updating a customisable product in Prisma
export const action = async ({ request }) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  console.log("form data: ", formData);
  const raw = formData.get("customisableProduct");
  console.log("raw form data:", raw);
  if (!raw) return { success: false, error: "No product submitted" };

  const product = JSON.parse(raw);

  const productId = product.id;
  const variantId = product.variantId;

  //const productId = extractId(product.id);
  //const variantId = extractId(product.variantId);
  //console.log(productId);
  //console.log(variantId);

  const imagesWithAreas = product.images?.filter(img => img.selectionBox);
  if (!imagesWithAreas || imagesWithAreas.length === 0) {
    return { success: false, error: "Each view must have a design area." };
  }

await prisma.customisableProduct.upsert({
    where: { variantId },
    update: {
      itemName: product.title,
      imageUrl: product.imageUrl,
      angles: {
        deleteMany: {}, 
        create: imagesWithAreas.map((img) => ({
          imageUrl: img.url,
          viewName: img.name,
          designAreas: {
            create: getDesignAreaCreate(img.selectionBox),
          },
        })),
      },
    },
    create: {
      productId,
      variantId,
      itemName: product.title,
      imageUrl: product.imageUrl, 
      angles: {
        create: imagesWithAreas.map((img) => ({
          imageUrl: img.url,
          viewName: img.name,
          designAreas: {
            create: getDesignAreaCreate(img.selectionBox),
          },
        })),
      },
    },
  });

  return { success: true };
};

// Main display component 
export default function Admin() {
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const fetcher = useFetcher();

  /// Show success banner briefly when a product is saved
  useEffect(() => {
    if (fetcher.data?.success) {
      setShowBanner(true);
      const timer = setTimeout(() => setShowBanner(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [fetcher.data]);

  // Trigger save via Remix fetcher when user clicks "Save"
  const handleSaveProduct = () => {
    if (!customisableProduct) return;
    fetcher.submit(
      { customisableProduct: JSON.stringify(customisableProduct) },
      { method: "post" }
    );
  };

  return (
    <Page>
      <TitleBar title="Product Customiser Admin Interface" />
      <BlockStack gap="200">
        <Layout>
          {/* Product selection card */}
          <Layout.Section>
            <Card>
              <BlockStack gap="500">
                <Text as="h2" variant="headingMd">
                  Choose an existing product to enable customisation!
                </Text>
                <ProductSelector onSelect={setCustomisableProduct} />
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Design area selection card */}
          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Select your design areas!
              </Text>

              {customisableProduct ? (
                customisableProduct.images?.map((img, index) => (
                  <div key={index} style={{ marginBottom: "20px" }}>
                    <Text as="h3" variant="headingSm">
                      {img.name}
                    </Text>
                    <ImagePopup
                      src={img.url}
                      alt={img.name}
                      onSelectBox={(newBox) =>
                        setCustomisableProduct((prev) => {
                          const updatedImages = [...prev.images];
                          updatedImages[index] = {
                            ...updatedImages[index],
                            selectionBox: newBox,
                          };
                          return { ...prev, images: updatedImages };
                        })
                      }
                      initialBox={img.selectionBox}
                    />

                    {img.selectionBox && (
                      <div style={{ marginTop: "10px" }}>
                        <Text as="p">Shape: {img.selectionBox.shape}</Text>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <Text as="h3" variant="headingMd">
                  No product selected.
                </Text>
              )}
            </Card>
          </Layout.Section>

          {/* Save / publish card */}
          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Publish customisation options!
              </Text>

              {customisableProduct?.images?.every(img => img.selectionBox) && (
                <Button
                  primary
                  onClick={handleSaveProduct}
                  loading={fetcher.state !== "idle"}
                >
                  Save Customisable Product
                </Button>
              )}

              {/* Temporary success banner */}
              {showBanner && (
                <Banner
                  title="Saved successfully"
                  status="success"
                  onDismiss={() => setShowBanner(false)}
                >
                  Your customisable product has been saved.
                </Banner>
              )}
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}