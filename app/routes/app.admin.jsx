import { useState, useEffect } from "react";
import {
  Page,
  BlockStack,
  InlineStack,
  Layout,
  Card,
  Text,
  Button,
  Banner,
  EmptyState,
  Divider,
} from "@shopify/polaris";
import { XIcon } from "@shopify/polaris-icons";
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

  const incompleteViews =
    customisableProduct?.images
      ?.map((img, i) =>
        !img.selectionBox ? img.name || `View ${i + 1}` : null
      )
      .filter(Boolean) || [];

  const handleDeleteView = (index) => {
    setCustomisableProduct((prev) => {
      if (!prev?.images) return prev;
      const updatedImages = prev.images.filter((_, i) => i !== index);
      return { ...prev, images: updatedImages };
    });
  };

  return (
    <Page>
      <TitleBar title="Customisable Product Designer" />

      <BlockStack gap="400">
        <Layout>
          {/* Product selection card */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Choose a product
                </Text>
                <Text variant="bodyMd" tone="subdued">
                  Select a product to make it customisable.
                </Text>
                <ProductSelector onSelect={setCustomisableProduct} />
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Design area selection card */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Select design areas
                </Text>

                {customisableProduct ? (
                  <BlockStack gap="400">
                    {customisableProduct.images?.map((img, index) => (
                      <Card key={index} sectioned>
                        <InlineStack gap="400" blockAlign="center">
                          {/* Image column */}
                          <div style={{ flex: "0 0 300px" }}>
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
                          </div>


                          <BlockStack gap="200">
                            <Text as="h3" variant="headingMd">
                              {img.name || `View ${index + 1}`}
                            </Text>
                            {img.selectionBox ? (
                              <Text as="p" tone="subdued">
                                Shape: {img.selectionBox.shape}
                              </Text>
                            ) : (
                              <Text as="p" tone="critical">
                                No design area selected
                              </Text>
                            )}
                          </BlockStack>
                          {/*
                            // Delete button also in select design area
                          <InlineStack gap="200" blockAlign="center">
                            <Text as="h3" variant="headingMd">
                              {img.name || `View ${index + 1}`}
                            </Text>
                            {index > 0 && (
                              <Button
                                icon={XIcon}
                                tone="critical"
                                variant="tertiary"
                                onClick={() => handleDeleteView(index)}
                                accessibilityLabel="Delete view"
                              />
                            )}
                          </InlineStack>
                          */}
                        </InlineStack>
                      </Card>
                    ))}
                  </BlockStack>
                ) : (
                  <EmptyState
                    heading="No product selected"
                    image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
                  >
                    <p>Select a product to start selecting design areas.</p>
                  </EmptyState>
                )}
              </BlockStack>
            </Card>
          </Layout.Section>

          {/* Save / publish card */}
          <Layout.Section>
            <Card>
              <BlockStack gap="400">
                <Text as="h2" variant="headingLg">
                  Publish options
                </Text>

                {customisableProduct ? (
                  <>
                    {incompleteViews.length === 0 ? (
                      <InlineStack align="start">
                        <Button
                          primary
                          onClick={handleSaveProduct}
                          loading={fetcher.state !== "idle"}
                        >
                          Save customisable product
                        </Button>
                      </InlineStack>
                    ) : (
                      <Banner status="warning" title="Incomplete setup">
                        <p>
                          Design areas need selecting on views:{" "}
                          {incompleteViews.join(", ")}
                        </p>
                      </Banner>
                    )}
                  </>
                ) : (
                  <Text as="p" tone="subdued">
                    Select a product first to enable saving.
                  </Text>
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
              </BlockStack>
            </Card>
          </Layout.Section>
        </Layout>
      </BlockStack>
    </Page>
  );
}
