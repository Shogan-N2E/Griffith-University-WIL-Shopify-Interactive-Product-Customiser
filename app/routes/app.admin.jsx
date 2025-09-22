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

function extractId(gid) {
  const id = gid.split("/").pop();
  return id;
}

export const loader = async ({ request }) => {
  await authenticate.admin(request);
  return null;
};

export const action = async ({ request }) => {
  await authenticate.admin(request);

  const formData = await request.formData();
  console.log("form data: ", formData);
  const raw = formData.get("customisableProduct");
  console.log("raw form data:", raw);
  if (!raw) return { success: false, error: "No product submitted" };

  const product = JSON.parse(raw);
  const productId = extractId(product.id);
  const variantId = extractId(product.variantId);
  console.log(productId);
  console.log(variantId);

  await prisma.CustomisableProduct.upsert({
    where: { variantId },
    update: {
      angles: {
        upsert: {
          // Use a UID for the angles
          // However for simplicity we are only using 1 angle and hard-coding the uid in
          where: { id: 1 },
          update: {
            imageUrl: product.imageUrl,
            designAreas: {
              upsert: {
                where: { id: 1 }, // <-- same here, because only 1 design area we're hard coding in a UID for simplicity
                update: product.selectionBox.shape === "rectangle"
                  ? {
                    shape: "rectangle",
                    x: product.selectionBox.x,
                    y: product.selectionBox.y,
                    w: product.selectionBox.width,
                    h: product.selectionBox.height,
                    cx: null,
                    cy: null,
                    rx: null,
                    ry: null,
                  }
                  : {
                    shape: "ellipse",
                    cx: product.selectionBox.cx,
                    cy: product.selectionBox.cy,
                    rx: product.selectionBox.rx,
                    ry: product.selectionBox.ry,
                    x: null,
                    y: null,
                    w: null,
                    h: null,
                  },
                create: product.selectionBox.shape === "rectangle"
                  ? {
                    shape: "rectangle",
                    x: product.selectionBox.x,
                    y: product.selectionBox.y,
                    w: product.selectionBox.width,
                    h: product.selectionBox.height,
                    cx: null,
                    cy: null,
                    rx: null,
                    ry: null,
                  }
                  : {
                    shape: "ellipse",
                    cx: product.selectionBox.cx,
                    cy: product.selectionBox.cy,
                    rx: product.selectionBox.rx,
                    ry: product.selectionBox.ry,
                    x: null,
                    y: null,
                    w: null,
                    h: null,
                  },
              },
            },
          },
          create: {
            imageUrl: product.imageUrl,
            designAreas: {
              create: product.selectionBox.shape === "rectangle"
                ? {
                  shape: "rectangle",
                  x: product.selectionBox.x,
                  y: product.selectionBox.y,
                  w: product.selectionBox.width,
                  h: product.selectionBox.height,
                  cx: null,
                  cy: null,
                  rx: null,
                  ry: null,
                }
                : {
                  shape: "ellipse",
                  cx: product.selectionBox.cx,
                  cy: product.selectionBox.cy,
                  rx: product.selectionBox.rx,
                  ry: product.selectionBox.ry,
                  x: null,
                  y: null,
                  w: null,
                  h: null,
                },
            },
          },
        },
      },
    },
    create: {
      productId,
      variantId,
      angles: {
        create: {
          imageUrl: product.imageUrl,
          designAreas: {
            create: product.selectionBox.shape === "rectangle"
              ? {
                shape: "rectangle",
                x: product.selectionBox.x,
                y: product.selectionBox.y,
                w: product.selectionBox.width,
                h: product.selectionBox.height,
                cx: null,
                cy: null,
                rx: null,
                ry: null,
              }
              : {
                shape: "ellipse",
                cx: product.selectionBox.cx,
                cy: product.selectionBox.cy,
                rx: product.selectionBox.rx,
                ry: product.selectionBox.ry,
                x: null,
                y: null,
                w: null,
                h: null,
              },
          },
        },
      },
    },
  });

  return { success: true };
};

export default function Admin() {
  const [customisableProduct, setCustomisableProduct] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const fetcher = useFetcher();

  // Show banner on success
  useEffect(() => {
    if (fetcher.data?.success) {
      setShowBanner(true);
      const timer = setTimeout(() => setShowBanner(false), 3000);
      return () => clearTimeout(timer);
    }
  }, [fetcher.data]);

  // Call this on button click to save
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

          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Select your design area!
              </Text>
              {customisableProduct ? (
                <ImagePopup
                  src={customisableProduct.imageUrl}
                  alt="Product Image"
                  onSelectBox={(newBox) =>
                    setCustomisableProduct((prev) => ({
                      ...prev,
                      selectionBox: newBox,
                    }))
                  }
                  initialBox={customisableProduct.selectionBox}
                />
              ) : (
                <Text as="h3" variant="headingMd">
                  No product selected.
                </Text>
              )}
              {customisableProduct?.selectionBox && (
                <div>
                  <p>Shape: {customisableProduct.selectionBox.shape}</p>

                  {customisableProduct.selectionBox.shape === "rectangle" ? (
                    <>
                      <p>x: {customisableProduct.selectionBox.x}</p>
                      <p>y: {customisableProduct.selectionBox.y}</p>
                      <p>w: {customisableProduct.selectionBox.width}</p>
                      <p>h: {customisableProduct.selectionBox.height}</p>
                    </>
                  ) : (
                    <>
                      <p>cx: {customisableProduct.selectionBox.cx}</p>
                      <p>cy: {customisableProduct.selectionBox.cy}</p>
                      <p>rx: {customisableProduct.selectionBox.rx}</p>
                      <p>ry: {customisableProduct.selectionBox.ry}</p>
                    </>
                  )}
                </div>
              )}
            </Card>
          </Layout.Section>

          <Layout.Section>
            <Card>
              <Text as="h2" variant="headingMd">
                Publish customisation options!
              </Text>

              {customisableProduct?.selectionBox && (
                <Button
                  primary
                  onClick={handleSaveProduct}
                  loading={fetcher.state !== "idle"}
                >
                  Save Customisable Product
                </Button>
              )}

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

